import { describe, expect, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { z } from 'zod'
import { LOGIN_COOKIE, PAGINATION, setUpFakeHub, TIMESTAMP } from '@tests/support/fake-hub'

const { getAdminMessage, getAdminMessageList, getMessagePage, getMessageTimeline } = await import('@entities/blog-message/blog-message')
const { messagePageQueryOptions, messageTimelineQueryOptions } = await import('@entities/blog-message/blog-message.client')

const hub = setUpFakeHub()

const MESSAGE_ID = '3f2b8c1e-5a47-4d9e-9b3a-1c2d3e4f5a6b'
const IMAGE = { id: 'image-1', url: 'https://image.test/a.webp', mimeType: 'image/webp', width: 640, height: null }
const MESSAGE = {
    id: MESSAGE_ID,
    userId: 'user-1',
    body: '첫 로그',
    replyToId: null,
    retweetOfId: null,
    createdAt: TIMESTAMP,
    updatedAt: TIMESTAMP,
    deletedAt: null,
}
const PAGE = {
    content: [{ ...MESSAGE, images: [IMAGE], user: { id: 'user-1', name: '홍길동', image: null } }],
    totalElements: 11,
    totalPages: 2,
    prev: null,
    next: 2,
}
const ADMIN_MESSAGE = { ...MESSAGE, userName: null, userEmail: null, likeCount: 1, bookmarkCount: 0, imageCount: 1 }
const ORIGINAL = { id: 'message-0', userId: 'user-3', userName: '이영희', body: '원글', createdAt: TIMESTAMP, deletedAt: null }

describe('공개 로그', () => {
    test('글쓴이의 로그를 10개씩 받아 logs 태그로 캐시한다', async () => {
        hub.answer(PAGE)

        expect(await getMessagePage('user/1', 2)).toEqual(PAGE)
        expect(hub.requests).toEqual([{ method: 'GET', url: '/api/blog/messages/user/user%2F1?page=2&size=10', cookie: null, visitor: null }])
        expect(hub.readFetchOptions()).toMatchObject({ next: { tags: ['logs'] } })
    })

    test('마지막 쪽에는 다음 쪽이 없다', async () => {
        const page = { ...PAGE, prev: 1, next: null }
        hub.answer(page)

        expect(await getMessagePage('user-1', 2)).toEqual(page)
    })

    test.each(['', '.', '..'])('글쓴이 번호가 %p 이면 서버와 브라우저 모두 요청하지 않는다', async (userId) => {
        await expect(getMessagePage(userId, 1)).rejects.toBeInstanceOf(z.ZodError)
        await expect(
            new QueryClient({ defaultOptions: { queries: { retry: false } } }).fetchQuery(messagePageQueryOptions(userId, 1)),
        ).rejects.toBeInstanceOf(z.ZodError)
        expect(hub.requests).toEqual([])
    })

    test('브라우저의 더 보기는 서버와 같은 주소를 부르고 키에 글쓴이가 있다', async () => {
        hub.answer(PAGE)
        await getMessagePage('user-1', 2)
        const options = messagePageQueryOptions('user-1', 2)

        expect<readonly unknown[]>(options.queryKey).toEqual(['message', 'page', 'user-1', 2])
        expect(await new QueryClient().fetchQuery(options)).toEqual(PAGE)
        expect(hub.requests[1]?.url).toBe(hub.requests[0]?.url)
    })
})

describe('모든 글쓴이의 로그', () => {
    const TIMELINE = { content: PAGE.content, nextCursor: 'next', totalElements: 11 }

    test('첫 쪽은 cursor 없이 받아 logs 태그로 캐시한다', async () => {
        hub.answer(TIMELINE)

        expect(await getMessageTimeline()).toEqual(TIMELINE)
        expect(hub.requests).toEqual([{ method: 'GET', url: '/api/blog/messages?limit=10', cookie: null, visitor: null }])
        expect(hub.readFetchOptions()).toMatchObject({ next: { tags: ['logs'] } })
    })

    test('브라우저는 같은 주소로 이어 읽고 마지막에는 nextCursor 가 없다', async () => {
        const last = { ...TIMELINE, nextCursor: null }
        hub.answer(last)
        const query = { cursor: 'next', limit: 5 }
        await getMessageTimeline(query)

        expect(await new QueryClient().fetchQuery(messageTimelineQueryOptions(query))).toEqual(last)
        expect(hub.requests.map(({ url }) => url)).toEqual(Array(2).fill('/api/blog/messages?cursor=next&limit=5'))
    })
})

describe('관리자의 로그', () => {
    test('검색어를 q 로 보내고 탈퇴한 사람의 로그도 받는다', async () => {
        hub.answerPage([ADMIN_MESSAGE])

        expect(await getAdminMessageList({ page: 1, keyword: ' log ', userId: 'user-1', deleted: 'only', kind: 'reply' })).toEqual({
            data: [ADMIN_MESSAGE],
            pagination: PAGINATION,
        })
        expect(hub.requests[0]).toMatchObject({
            url: '/api/blog/admin/messages?page=1&q=log&userId=user-1&deleted=only&kind=reply',
            cookie: LOGIN_COOKIE,
        })
    })

    test.each([
        ['원글이 있는 답글', { replyToId: 'message-0' }, ORIGINAL],
        ['원글이 지워진 답글', { replyToId: 'message-0' }, { ...ORIGINAL, deletedAt: TIMESTAMP }],
        ['원글이 영구히 지워진 답글', { replyToId: 'message-0' }, null],
        ['다시 올린 메시지', { retweetOfId: 'message-0' }, ORIGINAL],
        ['원글이 없는 글', {}, null],
    ])('상세는 반응과 원글을 함께 받는다: %s', async (_name, reference, original) => {
        const reaction = { userId: 'user-2', userName: '김철수', userEmail: 'kim@example.com', createdAt: TIMESTAMP }
        const detail = { ...ADMIN_MESSAGE, ...reference, images: [IMAGE], likes: [reaction], bookmarks: [], original }
        hub.answer(detail)

        expect(await getAdminMessage(MESSAGE_ID)).toEqual(detail)
        expect(hub.requests[0]?.url).toBe(`/api/blog/admin/messages/${MESSAGE_ID}`)
    })

    test('없는 로그와 형식이 틀린 번호는 null 이다', async () => {
        hub.reject('NOT_FOUND', 404)
        expect(await getAdminMessage(MESSAGE_ID)).toBeNull()
        expect(await getAdminMessage('../posts')).toBeNull()
        expect(hub.requests).toHaveLength(1)
    })
})
