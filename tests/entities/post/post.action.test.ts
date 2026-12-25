import { describe, expect, test } from 'bun:test'
import type { PostMutationResult } from '@entities/post/post-admin.schema'
import { LOGIN_COOKIE, setUpFakeHub, TIMESTAMP } from '@tests/support/fake-hub'

const {
    createPostAction,
    deletePostAction,
    discardPostDraftAction,
    publishPostAction,
    savePostDraftAction,
    setPostPublishedAction,
    unpublishPostAction,
    updatePostFlagsAction,
} = await import('@entities/post/post.action')

const hub = setUpFakeHub()

const LIST_TAGS = ['posts', 'categories', 'tags']
const POST_TAGS = [...LIST_TAGS, 'post:7']
const CONTENT = { title: '첫 글', description: '본문', categoryId: 1, tagIds: [3], isNotice: false, isHide: false, isComment: true }
const MUTATION_RESULT = { postId: 7, status: 'published', publishedAt: TIMESTAMP, revision: '1.0' } satisfies PostMutationResult

const readRequest = () => {
    const [request] = hub.requests
    return request && { method: request.method, url: request.url, body: request.body }
}

describe('새 글', () => {
    test('초안은 캐시를 비우지 않고 공개한 글은 목록, 카테고리, 태그를 비운다', async () => {
        hub.answer({ ...MUTATION_RESULT, status: 'draft', publishedAt: null })
        expect(await createPostAction(CONTENT)).toMatchObject({ success: true, data: { postId: 7, status: 'draft' } })
        expect(hub.requests[0]).toMatchObject({ method: 'POST', url: '/api/blog/posts', body: CONTENT, cookie: LOGIN_COOKIE })
        expect(hub.readExpiredTags()).toEqual([])

        hub.answer(MUTATION_RESULT)
        await createPostAction({ ...CONTENT, isPublished: true, publishedAt: '2026-12-26T09:00:00+09:00' })
        expect(hub.requests[1]?.body).toEqual({ ...CONTENT, isPublished: true, publishedAt: '2026-12-26T09:00:00+09:00' })
        expect(hub.readExpiredTags()).toEqual(LIST_TAGS)
    })

    test('일부만 채워도 채운 값만 보낸다', async () => {
        hub.answer({ ...MUTATION_RESULT, status: 'draft', publishedAt: null })

        expect(await createPostAction({ title: '첫 글' })).toMatchObject({ success: true })
        expect(readRequest()).toEqual({ method: 'POST', url: '/api/blog/posts', body: { title: '첫 글' } })
    })
})

describe('새 글의 키', () => {
    const createKey = '3f2b8c1e-5a47-4d9e-9b3a-1c2d3e4f5a6b'

    test('같은 글인지 가릴 키를 요청에 싣는다', async () => {
        hub.answer({ ...MUTATION_RESULT, status: 'draft', publishedAt: null })

        expect(await createPostAction({ ...CONTENT, createKey })).toMatchObject({ success: true })
        expect(readRequest()?.body).toEqual({ ...CONTENT, createKey })
    })

    test('형식이 틀린 키는 보내지 않는다', async () => {
        expect(await createPostAction({ ...CONTENT, createKey: 'first' })).toMatchObject({ success: false, error: { code: 'VALIDATION_ERROR' } })
        expect(hub.requests).toEqual([])
    })
})

describe('작업본', () => {
    test('초안 글을 저장하면 글에 바로 저장된다', async () => {
        hub.answer({ postId: 7, target: 'post', revision: '1.1', savedAt: TIMESTAMP })

        expect(await savePostDraftAction(7, { ...CONTENT, revision: '1.0' })).toMatchObject({ success: true, data: { target: 'post' } })
    })

    test('저장하고 버려도 캐시를 비우지 않는다', async () => {
        hub.answer({ postId: 7, target: 'draft', revision: '1.1', savedAt: TIMESTAMP })
        const input = { ...CONTENT, categoryId: null, revision: '1.0', force: true }
        expect(await savePostDraftAction(7, input)).toMatchObject({ success: true, data: { target: 'draft' } })
        expect(readRequest()).toEqual({ method: 'PUT', url: '/api/blog/posts/7/draft', body: input })

        hub.answer({ postId: 7, discarded: true, revision: '1.0' })
        expect(await discardPostDraftAction(7)).toMatchObject({ success: true, data: { discarded: true } })
        expect(hub.requests[1]).toMatchObject({ method: 'DELETE', url: '/api/blog/posts/7/draft' })
        expect(hub.readExpiredTags()).toEqual([])
    })
})

describe('상태를 바꾸는 요청', () => {
    test.each(['published', 'scheduled'])('편집기의 발행은 본문과 revision 을 보내고 %s 를 받는다', async (status) => {
        hub.answer({ ...MUTATION_RESULT, status })
        const input = { content: CONTENT, publishedAt: null, revision: '1.0' }

        expect(await publishPostAction(7, input)).toMatchObject({ success: true, data: { status } })
        expect(readRequest()).toEqual({ method: 'POST', url: '/api/blog/posts/7/publish', body: input })
        expect(hub.readExpiredTags()).toEqual(POST_TAGS)
    })

    test('편집기의 발행 취소는 초안이 된다', async () => {
        hub.answer({ postId: 7, status: 'draft', revision: '1.1' })
        const input = { content: CONTENT, revision: '1.0' }

        expect(await unpublishPostAction(7, input)).toMatchObject({ success: true, data: { status: 'draft' } })
        expect(readRequest()).toEqual({ method: 'POST', url: '/api/blog/posts/7/unpublish', body: input })
        expect(hub.readExpiredTags()).toEqual(POST_TAGS)
    })

    test('상태 전환은 바뀐 값만 보내고 공개 여부는 받지 않는다', async () => {
        hub.answer(MUTATION_RESULT)
        const input = { isHide: true, revision: '1.0', isPublished: false }

        expect(await updatePostFlagsAction(7, input)).toEqual({ success: true, data: MUTATION_RESULT })
        expect(readRequest()).toEqual({ method: 'PUT', url: '/api/blog/posts/7', body: { isHide: true, revision: '1.0' } })
        expect(hub.readExpiredTags()).toEqual(POST_TAGS)
    })

    test('목록의 공개는 공개 여부만 보내고 그 글과 목록의 캐시를 비운다', async () => {
        hub.answer(MUTATION_RESULT)

        expect(await setPostPublishedAction(7, true)).toEqual({ success: true, data: MUTATION_RESULT })
        expect(readRequest()).toEqual({ method: 'PUT', url: '/api/blog/posts/7', body: { isPublished: true } })
        expect(hub.readExpiredTags()).toEqual(POST_TAGS)
    })

    test('목록의 공개 취소는 공개 여부만 보내고 예약한 글이면 초안이 된다', async () => {
        const draft = { postId: 7, status: 'draft', publishedAt: null, revision: '1.1' } satisfies PostMutationResult
        hub.answer(draft)

        expect(await setPostPublishedAction(7, false)).toEqual({ success: true, data: draft })
        expect(readRequest()).toEqual({ method: 'PUT', url: '/api/blog/posts/7', body: { isPublished: false } })
        expect(hub.readExpiredTags()).toEqual(POST_TAGS)
    })

    test('삭제는 그 글의 댓글 캐시까지 비운다', async () => {
        hub.answer({ postId: 7 })

        expect(await deletePostAction(7)).toEqual({ success: true, data: { postId: 7 } })
        expect(readRequest()).toMatchObject({ method: 'DELETE', url: '/api/blog/admin/posts/7' })
        expect(hub.readExpiredTags()).toEqual([...POST_TAGS, 'comments:7'])
    })
})

describe('실패', () => {
    test('글 번호가 틀리면 hub 를 부르지 않는다', async () => {
        expect(await deletePostAction(0)).toMatchObject({ success: false, error: { code: 'VALIDATION_ERROR', status: 400 } })
        expect(hub.requests).toEqual([])
    })

    test.each(['"true"', '1', 'null'])('공개 여부가 boolean 이 아닌 %s 이면 hub 를 부르지 않는다', async (value) => {
        expect(await setPostPublishedAction(7, JSON.parse(value))).toMatchObject({
            success: false,
            error: { code: 'VALIDATION_ERROR', status: 400 },
        })
        expect(hub.requests).toEqual([])
        expect(hub.readExpiredTags()).toEqual([])
    })

    test('충돌과 끊긴 연결은 코드가 다르고 캐시를 비우지 않는다', async () => {
        hub.reject('BLOG_POST_CONFLICT', 409)
        expect(await updatePostFlagsAction(7, { isNotice: true })).toMatchObject({
            success: false,
            error: { code: 'BLOG_POST_CONFLICT', status: 409 },
        })

        hub.disconnect()
        expect(await updatePostFlagsAction(7, { isNotice: true })).toMatchObject({ success: false, error: { code: 'NETWORK', status: 0 } })
        expect(hub.readExpiredTags()).toEqual([])
    })
})
