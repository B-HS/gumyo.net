import { describe, expect, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { LOGIN_COOKIE, PAGINATION, setUpFakeHub, TIMESTAMP } from '@tests/support/fake-hub'

const { getAdminCommentList, getCommentList } = await import('@entities/post-comment/post-comment')
const { viewerCommentsQueryOptions } = await import('@entities/post-comment/post-comment.client')

const { createCommentAction, updateCommentAction } = await import('@entities/post-comment/post-comment.action')

const hub = setUpFakeHub()

const RECORD = {
    commentId: 1,
    postId: 7,
    userId: 'user-1',
    userName: '홍길동',
    comment: '',
    createdAt: TIMESTAMP,
    updatedAt: TIMESTAMP,
    isHide: true,
}
const COMMENT = { ...RECORD, userImage: null }

describe('공개 댓글', () => {
    test('쿠키 없이 받아 그 글의 댓글 태그로 캐시한다', async () => {
        hub.answer({ comments: [COMMENT] })

        expect(await getCommentList(7)).toEqual([COMMENT])
        expect(hub.requests).toEqual([{ method: 'GET', url: '/api/blog/comments?postId=7', cookie: null, visitor: null }])
        expect(hub.readFetchOptions()).toMatchObject({ next: { tags: ['comments:7'] } })
    })

    test('가림, 비밀, 글쓴이 표시를 받고 비밀 여부는 없을 수 있다', async () => {
        const comments = [
            { ...COMMENT, isModerated: true, isMasked: true, isAuthor: false },
            { ...COMMENT, commentId: 2, isModerated: false, isSecret: true, isMasked: false, isAuthor: true },
        ]
        hub.answer({ comments })

        expect(await getCommentList(7)).toEqual(comments)
    })

    test('글이 없으면 빈 목록이고 다른 실패는 던진다', async () => {
        hub.reject('BLOG_POST_NOT_FOUND', 404)
        expect(await getCommentList(7)).toEqual([])

        hub.reject('INTERNAL_ERROR', 500)
        await expect(getCommentList(7)).rejects.toMatchObject({ status: 500 })
    })
})

describe('로그인한 사람의 댓글', () => {
    test('브라우저에서 쿠키와 함께 받고 키가 viewer 로 시작한다', async () => {
        hub.answer({ comments: [{ ...COMMENT, comment: '내 비밀 댓글' }] })
        const options = viewerCommentsQueryOptions(7)

        expect<readonly unknown[]>(options.queryKey).toEqual(['viewer', 'comments', 7])
        expect(await new QueryClient().fetchQuery(options)).toMatchObject([{ comment: '내 비밀 댓글' }])
        expect(hub.requests[0]?.url).toBe('/api/blog/comments?postId=7')
        expect(hub.readFetchOptions()).toMatchObject({ credentials: 'include' })
    })
})

describe('관리자의 댓글 목록', () => {
    test('검색어를 q 로 보내고 탈퇴한 사람과 지워진 글의 댓글도 받는다', async () => {
        const records = [
            { ...RECORD, postTitle: '첫 글', userEmail: 'hong@example.com', isModerated: true, isSecret: false },
            { ...RECORD, commentId: 2, postTitle: null, userName: null, userEmail: null, isModerated: false, isSecret: true },
        ]
        hub.answerPage(records)

        expect(await getAdminCommentList({ page: 2, keyword: ' 광고 ', postId: 7, userId: 'user-1', isHide: false })).toEqual({
            data: records,
            pagination: PAGINATION,
        })
        expect(hub.requests[0]).toMatchObject({
            url: `/api/blog/admin/comments?page=2&q=${encodeURIComponent('광고')}&postId=7&userId=user-1&isHide=false`,
            cookie: LOGIN_COOKIE,
        })
    })

    test('숨김과 비밀을 나눠 주지 않는 옛 응답은 둘 다 아닌 것으로 읽는다', async () => {
        hub.answerPage([{ ...RECORD, postTitle: '첫 글', userEmail: null }])

        expect((await getAdminCommentList({ page: 1 })).data).toMatchObject([{ isHide: true, isModerated: false, isSecret: false }])
    })
})

describe('작성과 수정의 결과', () => {
    test('작성은 새 댓글과 그 글의 댓글 수를 돌려준다', async () => {
        const data = { commentId: 1, comment: COMMENT, commentCount: 4 }
        hub.answer(data)

        expect(await createCommentAction({ postId: 7, comment: '안녕', isHide: false })).toEqual({ success: true, data })
    })

    test('수정은 고친 댓글을 돌려준다', async () => {
        const data = { success: true, postId: 7, comment: COMMENT }
        hub.answer(data)

        expect(await updateCommentAction(1, 7, { comment: '안녕' })).toMatchObject({ success: true, data })
    })
})
