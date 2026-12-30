import { beforeEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { EditorSessionContext } from '@features/blog/editor/editor-session-context'
import { type ActionResult, createActionFailure } from '@shared/api/action-result'
import { ApiError, COMMON_ERROR_MESSAGE } from '@shared/api/api-error'
import { createEditorSession } from '@tests/support/create-editor-session'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'

const deletePost = mock<(postId: number) => Promise<ActionResult<{ postId: number }>>>(async (postId) => ({ success: true, data: { postId } }))
const [replace, push, markDeleted] = [mock(), mock(), mock(() => {})]
const { showSuccess, showError } = setUpFakeToast()

const navigation = await import('next/navigation')
mock.module('next/navigation', () => ({ ...navigation, useRouter: () => ({ replace, push }) }))
mock.module('@entities/post/post.action', () => ({ deletePostAction: deletePost }))

const { EditorPostDeleteButton } = await import('@widgets/blog/editor/editor-post-delete-button.client')

const openDialog = () => {
    render(
        <EditorSessionContext value={createEditorSession({ commentCount: 3, markDeleted })}>
            <EditorPostDeleteButton postId={7} />
        </EditorSessionContext>,
        { wrapper: createQueryWrapper(new QueryClient()) },
    )
    fireEvent.click(screen.getByRole('button', { name: '글 삭제' }))

    return within(screen.getByRole('alertdialog'))
}

const press = (dialog: ReturnType<typeof openDialog>, name: string) => act(async () => fireEvent.click(dialog.getByRole('button', { name })))

beforeEach(() => [deletePost, replace, push, markDeleted].forEach((fake) => fake.mockClear()))

test('취소하면 지우지 않는다', async () => {
    const dialog = openDialog()
    expect(screen.getByRole('alertdialog').textContent).toContain('댓글 3개')
    await press(dialog, '취소')

    expect(deletePost).not.toHaveBeenCalled()
})

test('지운 뒤에는 편집 주소를 목록으로 바꾼다', async () => {
    await press(openDialog(), '삭제')

    expect(deletePost.mock.calls).toEqual([[7]])
    expect(markDeleted).toHaveBeenCalledTimes(1)
    expect(replace.mock.calls).toEqual([['/article']])
    expect(push).not.toHaveBeenCalled()
    expect(showSuccess).toHaveBeenCalledWith('포스트가 삭제되었습니다')
})

test('지우지 못하면 편집기에 남는다', async () => {
    deletePost.mockResolvedValueOnce(createActionFailure(new ApiError('NETWORK')))
    await press(openDialog(), '삭제')

    expect(showError).toHaveBeenCalledWith(COMMON_ERROR_MESSAGE.NETWORK)
    expect(markDeleted).not.toHaveBeenCalled()
    expect(replace).not.toHaveBeenCalled()
})
