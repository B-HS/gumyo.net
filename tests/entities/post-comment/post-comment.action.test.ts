import { describe, expect, test } from 'bun:test'
import { setUpFakeHub } from '@tests/support/fake-hub'

const { adminDeleteCommentAction, adminHideCommentAction, createCommentAction, deleteCommentAction, updateCommentAction } =
    await import('@entities/post-comment/post-comment.action')

const hub = setUpFakeHub()

const TAGS = ['comments:7', 'post:7']
const SURROGATE_PAIR = String.fromCodePoint(0x1f600)

describe('댓글 쓰기', () => {
    test('앞뒤 공백을 빼고 보낸 뒤 그 글과 그 글의 댓글 캐시를 비운다', async () => {
        hub.answer({ commentId: 1 })

        expect(await createCommentAction({ postId: 7, comment: ' 안녕하세요 ', isHide: true })).toEqual({ success: true, data: { commentId: 1 } })
        expect(hub.requests[0]).toMatchObject({
            method: 'POST',
            url: '/api/blog/comments',
            body: { postId: 7, comment: '안녕하세요', isHide: true },
        })
        expect(hub.readExpiredTags()).toEqual(TAGS)
    })

    test.each([
        ['한글', '가'],
        ['코드 단위가 둘인 글자', SURROGATE_PAIR],
    ])('%s 5000자까지 받는다', async (_name, character) => {
        hub.answer({ commentId: 1 })

        expect(await createCommentAction({ postId: 7, comment: character.repeat(5000), isHide: false })).toMatchObject({ success: true })
    })

    test.each([
        ['5001자인', '가'.repeat(5001)],
        ['코드 단위가 둘인 글자로 5001자인', SURROGATE_PAIR.repeat(5001)],
        ['공백뿐인', ' \n '],
        ['빈', ''],
    ])('%s 댓글은 보내지 않는다', async (_name, comment) => {
        expect(await createCommentAction({ postId: 7, comment, isHide: false })).toMatchObject({
            success: false,
            error: { code: 'VALIDATION_ERROR', status: 400 },
        })
        expect(hub.requests).toEqual([])
    })
})

describe('댓글 수정과 삭제', () => {
    test('공개 여부만 고칠 수 있고 hub 가 알려 준 글의 캐시를 비운다', async () => {
        hub.answer({ success: true, postId: 7 })

        expect(await updateCommentAction(1, 9, { isHide: false })).toMatchObject({ success: true })
        expect(hub.requests[0]).toMatchObject({ method: 'PATCH', url: '/api/blog/comments/1', body: { isHide: false } })
        expect(hub.readExpiredTags()).toEqual(TAGS)
    })

    test('본문을 고칠 때도 길이를 검사한다', async () => {
        expect(await updateCommentAction(1, 7, { comment: '' })).toMatchObject({ success: false, error: { code: 'VALIDATION_ERROR' } })
        expect(hub.requests).toEqual([])
    })

    test('지운 뒤 캐시를 비운다', async () => {
        hub.answer({ success: true, postId: 7 })

        expect(await deleteCommentAction(1, 9)).toMatchObject({ success: true })
        expect(hub.requests[0]).toMatchObject({ method: 'DELETE', url: '/api/blog/comments/1' })
        expect(hub.readExpiredTags()).toEqual(TAGS)
    })
})

describe('관리자의 댓글 관리', () => {
    test.each([true, false])('비밀 여부를 원하는 값 %p 로 바꾼다', async (isHide) => {
        hub.answer({ commentId: 1, isHide })

        expect(await adminHideCommentAction(1, 7, isHide)).toEqual({ success: true, data: { commentId: 1, isHide } })
        expect(hub.requests[0]).toMatchObject({ method: 'PATCH', url: '/api/blog/admin/comments/1', body: { isHide } })
        expect(hub.readExpiredTags()).toEqual(TAGS)
    })

    test('남의 댓글을 지운다', async () => {
        hub.answer({ commentId: 1 })

        expect(await adminDeleteCommentAction(1, 7)).toEqual({ success: true, data: { commentId: 1 } })
        expect(hub.requests[0]).toMatchObject({ method: 'DELETE', url: '/api/blog/admin/comments/1' })
        expect(hub.readExpiredTags()).toEqual(TAGS)
    })

    test('거절되면 캐시를 비우지 않는다', async () => {
        hub.reject('BLOG_COMMENT_NOT_FOUND', 404)

        expect(await adminDeleteCommentAction(1, 7)).toMatchObject({ success: false, error: { code: 'BLOG_COMMENT_NOT_FOUND', status: 404 } })
        expect(hub.readExpiredTags()).toEqual([])
    })
})
