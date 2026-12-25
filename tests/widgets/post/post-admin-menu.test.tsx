import { beforeEach, describe, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import type { PostMutationResult } from '@entities/post/post-admin.schema'
import { type ActionResult, createActionFailure } from '@shared/api/action-result'
import { ApiError } from '@shared/api/api-error'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'
import type { PostAdminMenuProps } from '@widgets/post/post-admin-menu.client'

const POST_ID = 128
const LIST_PATH = '/article'
const PREVIEW_PATH = '/preview/128'
const FALLBACK = '포스트를 수정하지 못했습니다. 잠시 뒤 다시 시도해 주세요'

const createSaved = (revision: string): ActionResult<PostMutationResult> => ({
    success: true,
    data: { postId: POST_ID, status: 'published', publishedAt: null, revision },
})

const updateFlags = mock<(postId: number, input: object) => Promise<ActionResult<PostMutationResult>>>(async () => createSaved('r2'))
const deletePost = mock<(postId: number) => Promise<ActionResult<{ postId: number }>>>(async () => ({ success: true, data: { postId: POST_ID } }))
const [push, replace, refresh] = [mock(), mock(), mock()]
const { showSuccess, showError } = setUpFakeToast()

const navigation = await import('next/navigation')
mock.module('next/navigation', () => ({ ...navigation, useRouter: () => ({ push, replace, refresh }) }))
mock.module('@entities/post/post.action', () => ({ updatePostFlagsAction: updateFlags, deletePostAction: deletePost }))

const { PostAdminMenu } = await import('@widgets/post/post-admin-menu.client')

const renderMenu = (props: Partial<PostAdminMenuProps> = {}) => {
    const QueryWrapper = createQueryWrapper(new QueryClient())
    const createElement = (nextProps: Partial<PostAdminMenuProps> = {}) => (
        <QueryWrapper>
            <TooltipProvider>
                <PostAdminMenu
                    postId={POST_ID}
                    initialFlags={{ isNotice: false, isComment: true, isHide: false }}
                    commentCount={3}
                    {...props}
                    {...nextProps}
                />
            </TooltipProvider>
        </QueryWrapper>
    )
    const { rerender } = render(createElement())
    return { update: (nextProps: Partial<PostAdminMenuProps>) => rerender(createElement(nextProps)) }
}

const selectItem = async (name: string) => {
    await act(async () => fireEvent.keyDown(screen.getByRole('button', { name: '글 관리 더보기' }), { key: 'ArrowDown' }))
    await act(async () => fireEvent.click(screen.getByRole('menuitem', { name })))
}

const confirmDelete = async () => {
    await selectItem('삭제')
    await act(async () => fireEvent.click(screen.getByRole('button', { name: '삭제' })))
}

beforeEach(() => [updateFlags, deletePost, push, replace, refresh].forEach((fake) => fake.mockClear()))

describe('PostAdminMenu', () => {
    test('바꾼 값 하나만 보내고 다음에는 반대 동작을 보인다', async () => {
        renderMenu()
        await selectItem('댓글 닫기')
        await waitFor(() => expect(showSuccess).toHaveBeenCalledWith('포스트가 수정되었습니다'))
        await selectItem('댓글 열기')
        await waitFor(() => expect(showSuccess).toHaveBeenCalledTimes(2))

        expect(updateFlags.mock.calls).toEqual([
            [POST_ID, { isComment: false }],
            [POST_ID, { isComment: true }],
        ])
        expect(replace).not.toHaveBeenCalled()
    })

    test('받은 revision 을 보내고 다음 요청에는 응답의 revision 을 보낸다', async () => {
        const { update } = renderMenu({ revision: 'r1' })
        await selectItem('공지로 고정')
        await waitFor(() => expect(showSuccess).toHaveBeenCalledTimes(1))
        await selectItem('댓글 닫기')
        await waitFor(() => expect(showSuccess).toHaveBeenCalledTimes(2))

        update({ revision: 'r9', initialFlags: { isNotice: false, isComment: true, isHide: false } })
        await selectItem('공지로 고정')
        await waitFor(() => expect(showSuccess).toHaveBeenCalledTimes(3))

        expect(updateFlags.mock.calls.map(([, input]) => input)).toEqual([
            { isNotice: true, revision: 'r1' },
            { isComment: false, revision: 'r2' },
            { isNotice: true, revision: 'r9' },
        ])
    })

    test('숨기면 받은 주소로 옮기고 주소가 없으면 머문다', async () => {
        const { update } = renderMenu()
        await selectItem('숨기기')
        await waitFor(() => expect(showSuccess).toHaveBeenCalledTimes(1))
        expect(replace).not.toHaveBeenCalled()

        update({ hiddenRedirectPath: PREVIEW_PATH })
        await selectItem('숨김 해제')
        await waitFor(() => expect(showSuccess).toHaveBeenCalledTimes(2))
        expect(replace).not.toHaveBeenCalled()

        await selectItem('숨기기')
        await waitFor(() => expect(replace.mock.calls).toEqual([[PREVIEW_PATH]]))
    })

    test('저장에 실패하면 값을 그대로 두고 까닭을 알린다', async () => {
        updateFlags.mockResolvedValueOnce(createActionFailure(new ApiError('BLOG_POST_CONFLICT')))
        updateFlags.mockResolvedValueOnce(createActionFailure(new ApiError('INTERNAL_ERROR')))
        renderMenu({ hiddenRedirectPath: PREVIEW_PATH })
        await selectItem('숨기기')
        await waitFor(() => expect(showError).toHaveBeenCalledTimes(1))
        await selectItem('숨기기')
        await waitFor(() => expect(showError).toHaveBeenCalledTimes(2))

        expect(showError.mock.calls).toEqual([['다른 곳에서 이 글이 바뀌었습니다. 새로고침한 뒤 다시 시도해 주세요'], [FALLBACK]])
        expect(replace).not.toHaveBeenCalled()
    })

    test('취소하면 지우지 않는다', async () => {
        renderMenu()
        await selectItem('삭제')
        expect(screen.getByRole('alertdialog', { name: '글 삭제' }).textContent).toContain('이 글과 댓글 3개가 삭제됩니다.')
        await act(async () => fireEvent.click(screen.getByRole('button', { name: '취소' })))

        await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull())
        expect(deletePost).not.toHaveBeenCalled()
    })

    test('지운 뒤 방문 기록을 남기지 않고 옮긴다', async () => {
        renderMenu({ deletedRedirectPath: LIST_PATH })
        await confirmDelete()

        await waitFor(() => expect(showSuccess).toHaveBeenCalledWith('포스트가 삭제되었습니다'))
        expect(deletePost.mock.calls).toEqual([[POST_ID]])
        expect(replace.mock.calls).toEqual([[LIST_PATH]])
        expect([push.mock.calls.length, refresh.mock.calls.length]).toEqual([0, 0])
    })

    test('옮길 주소가 없으면 그 자리에서 화면을 새로 그린다', async () => {
        renderMenu()
        await confirmDelete()

        await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1))
        expect(replace).not.toHaveBeenCalled()
    })

    test('지우지 못하면 까닭을 알리고 창을 닫은 채 머문다', async () => {
        deletePost.mockResolvedValueOnce(createActionFailure(new ApiError('BLOG_POST_NOT_FOUND')))
        renderMenu({ deletedRedirectPath: LIST_PATH })
        await confirmDelete()

        await waitFor(() => expect(showError.mock.calls).toEqual([['이미 삭제되었거나 없는 글입니다']]))
        await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull())
        expect([replace.mock.calls.length, refresh.mock.calls.length]).toEqual([0, 0])
    })
})
