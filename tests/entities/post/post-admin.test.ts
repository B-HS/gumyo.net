import { describe, expect, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { LOGIN_COOKIE, PAGINATION, setUpFakeHub, TIMESTAMP } from '@tests/support/fake-hub'
import { POST, POST_DETAIL } from '@tests/support/post-fixture'

const { getAdminPostCounts, getAdminPostList, getPostEditorState } = await import('@entities/post/post-admin')
const { adminPostCountsQueryOptions, fetchPostEditorState } = await import('@entities/post/post.client')

const hub = setUpFakeHub()

const COUNTS = { published: 1, scheduled: 0, draft: 2, hidden: 0, revising: 1 }
const EDITOR_STATE = {
    post: POST_DETAIL,
    draft: {
        title: '작업본',
        description: '',
        categoryId: null,
        tagIds: [3],
        isNotice: false,
        isHide: false,
        isComment: true,
        savedAt: TIMESTAMP,
        revision: 2,
        baseRevision: 1,
        isStale: false,
    },
    revision: '1.2',
}

describe('관리용 글 조회', () => {
    test('목록은 상태 조건과 로그인 쿠키를 보내고 캐시하지 않는다', async () => {
        hub.answerPage([{ ...POST, revision: '1.0' }, POST])

        expect(await getAdminPostList({ status: 'draft', page: 1, keyword: ' bun ', isHide: 'true' })).toEqual({
            data: [{ ...POST, revision: '1.0' }, POST],
            pagination: PAGINATION,
        })
        expect(hub.requests[0]).toMatchObject({
            url: '/api/blog/posts?page=1&view=summary&keyword=bun&isHide=true&status=draft',
            cookie: LOGIN_COOKIE,
        })
        expect(hub.readFetchOptions()).toMatchObject({ cache: 'no-store' })
    })

    test('목록의 모든 조건을 쿼리로 보낸다', async () => {
        hub.answerPage([])
        await getAdminPostList({
            page: 2,
            limit: 24,
            keyword: 'bun',
            categoryId: 5,
            tagId: 9,
            tagIds: '1,2',
            tagMatch: 'all',
            isNotice: 'true',
            isPublished: 'false',
            isHide: 'true',
            status: 'scheduled',
            sort: 'views',
            order: 'asc',
        })

        expect(hub.requests[0]?.url).toBe(
            '/api/blog/posts?page=2&limit=24&view=summary&keyword=bun&categoryId=5&tagId=9&tagIds=1%2C2&tagMatch=all&isNotice=true&isPublished=false&isHide=true&status=scheduled&sort=views&order=asc',
        )
    })

    test('편집기의 글이 없으면 null 이고 권한이 없으면 상태를 담아 던진다', async () => {
        hub.answer(EDITOR_STATE)
        expect(await getPostEditorState(7)).toEqual(EDITOR_STATE)

        hub.reject('BLOG_POST_NOT_FOUND', 404)
        expect(await getPostEditorState(7)).toBeNull()

        hub.reject('FORBIDDEN', 403)
        await expect(getPostEditorState(7)).rejects.toMatchObject({ status: 403 })
        expect(hub.requests.map(({ url }) => url)).toEqual(Array(3).fill('/api/blog/admin/posts/7'))
    })

    test('작업본이 없는 글도 편집기에서 연다', async () => {
        const state = { ...EDITOR_STATE, draft: null }
        hub.answer(state)

        expect(await getPostEditorState(7)).toEqual(state)
    })

    test('상태별 개수를 읽는다', async () => {
        hub.answer(COUNTS)

        expect(await getAdminPostCounts()).toEqual(COUNTS)
        expect(hub.requests[0]).toMatchObject({ url: '/api/blog/admin/posts/counts', cookie: LOGIN_COOKIE })
    })
})

describe('브라우저의 관리용 조회', () => {
    test('개수의 키는 viewer 로 시작한다', async () => {
        hub.answer(COUNTS)
        const options = adminPostCountsQueryOptions()

        expect(options.queryKey[0]).toBe('viewer')
        expect(await new QueryClient().fetchQuery(options)).toEqual(COUNTS)
        expect(hub.requests[0]?.url).toBe('/api/blog/admin/posts/counts')
        expect(hub.readFetchOptions()).toMatchObject({ credentials: 'include' })
    })

    test('편집기의 최신 상태를 쿠키와 함께 요청하고 없는 글은 던진다', async () => {
        hub.answer(EDITOR_STATE)
        expect(await fetchPostEditorState(7)).toEqual(EDITOR_STATE)
        expect(hub.requests[0]?.url).toBe('/api/blog/admin/posts/7')
        expect(hub.readFetchOptions()).toMatchObject({ credentials: 'include' })

        hub.reject('BLOG_POST_NOT_FOUND', 404)
        await expect(fetchPostEditorState(7)).rejects.toMatchObject({ code: 'BLOG_POST_NOT_FOUND', status: 404 })
    })
})
