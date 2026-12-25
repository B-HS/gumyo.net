import { afterEach, describe, expect, mock, spyOn, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import ko from '@shared/iidx-rank/messages/ko.json'
import { IIDX_QUERY_KEY } from '@shared/iidx-rank/query/query-key'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { mockNextIntl } from '@tests/support/next-intl'
import { createDataResponse, createErrorResponse } from '@tests/support/stub-hub'

mockNextIntl(ko)

const { useBoardPost, useCreatePost, useDeletePost } = await import('@entities/iidx-rank/board/board.query')

const { showSuccess, showError } = setUpFakeToast()

const POST_ID = '11111111-1111-4111-8111-111111111111'
const CONTENT = { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: '본문' }] }] }
const POST = {
    id: POST_ID,
    kind: 'general',
    title: '제목',
    author: { handle: 'writer', name: '글쓴이', avatarUrl: null, isPublic: true },
    commentCount: 0,
    createdAt: '2026-10-07T10:05:00.000Z',
    updatedAt: '2026-10-07T10:05:00.000Z',
    content: CONTENT,
    canEdit: true,
    canDelete: true,
}

afterEach(() => mock.restore())

describe('글 삭제', () => {
    const openPostAndDelete = async (deleteResponse: Response) => {
        const queryClient = new QueryClient()
        const request = spyOn(globalThis, 'fetch').mockResolvedValueOnce(createDataResponse(POST)).mockResolvedValue(deleteResponse)
        const { result } = renderHook(() => ({ post: useBoardPost(POST_ID), deletePost: useDeletePost() }), {
            wrapper: createQueryWrapper(queryClient),
        })
        await waitFor(() => expect(result.current.post.isSuccess).toBe(true))
        await act(() => result.current.deletePost.mutateAsync(POST_ID).catch(() => undefined))

        return {
            methods: request.mock.calls.map(([, init]) => init?.method),
            isPostInvalidated: queryClient.getQueryState(IIDX_QUERY_KEY.BOARD.POST(POST_ID))?.isInvalidated,
        }
    }

    test('보고 있던 글을 낡은 것으로 표시하되 지운 글을 다시 받지 않는다', async () => {
        const { methods, isPostInvalidated } = await openPostAndDelete(createDataResponse({ id: POST_ID }))

        expect(methods).toEqual(['GET', 'DELETE'])
        expect(isPostInvalidated).toBe(true)
        expect(showSuccess.mock.calls).toEqual([[ko.board.postDeleteSuccess]])
    })

    test('지우지 못하면 알리고 받은 글을 그대로 둔다', async () => {
        const { isPostInvalidated } = await openPostAndDelete(createErrorResponse(500, 'INTERNAL_ERROR', '삭제 실패'))

        expect(isPostInvalidated).toBe(false)
        expect(showSuccess).not.toHaveBeenCalled()
        expect(showError.mock.calls).toEqual([[ko.board.postDeleteError]])
    })
})

test('글을 쓰지 못한 이유는 폼이 보이므로 알림을 띄우지 않는다', async () => {
    spyOn(globalThis, 'fetch').mockResolvedValue(createErrorResponse(413, 'PAYLOAD_TOO_LARGE', '본문 초과'))
    const { result } = renderHook(() => useCreatePost(), { wrapper: createQueryWrapper(new QueryClient()) })
    await act(() => result.current.mutateAsync({ kind: 'general', title: '제목', content: CONTENT }).catch(() => undefined))

    await waitFor(() => expect(result.current.error).toMatchObject({ code: 'PAYLOAD_TOO_LARGE' }))
    expect(showError).not.toHaveBeenCalled()
})
