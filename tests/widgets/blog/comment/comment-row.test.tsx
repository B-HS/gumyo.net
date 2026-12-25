import { beforeEach, describe, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { CommentRecord, CommentUpdateRequest } from '@entities/post-comment/post-comment.schema'
import { CommentCountProvider } from '@features/blog/comment-count/comment-count-provider.client'
import { CommentCount } from '@features/blog/comment-count/comment-count.client'
import { type ActionResult, createActionFailure } from '@shared/api/action-result'
import { ApiError } from '@shared/api/api-error'
import { OWNER_USER_ID } from '@shared/blog/constants/site'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'

type Answer = ActionResult<unknown>

const OK: Answer = { success: true, data: { success: true, postId: 7 } }
const updateComment = mock<(commentId: number, postId: number, input: CommentUpdateRequest) => Promise<Answer>>(async () => OK)
const deleteComment = mock<(commentId: number, postId: number) => Promise<Answer>>(async () => OK)
const adminDeleteComment = mock<(commentId: number, postId: number) => Promise<Answer>>(async () => OK)
const adminHideComment = mock<(commentId: number, postId: number, isHide: boolean) => Promise<Answer>>(async () => OK)
const { showSuccess, showError } = setUpFakeToast()

mock.module('@entities/post-comment/post-comment.action', () => ({
    updateCommentAction: updateComment,
    deleteCommentAction: deleteComment,
    adminDeleteCommentAction: adminDeleteComment,
    adminHideCommentAction: adminHideComment,
}))

const { CommentRow } = await import('@widgets/blog/comment/comment-row.client')

const COMMENT: CommentRecord = {
    commentId: 1,
    postId: 7,
    userId: 'user-1',
    userName: '홍길동',
    userImage: null,
    comment: '첫 댓글',
    createdAt: '2026-12-25T00:30:00.000Z',
    updatedAt: '2026-12-25T00:30:00.000Z',
    isHide: false,
}
const AUTHOR = { id: 'user-1', isAdmin: false }
const ADMIN = { id: 'admin-1', isAdmin: true }

const renderRow = (comment: Partial<CommentRecord> = {}, viewer: typeof AUTHOR | null = null) => {
    const Wrapper = createQueryWrapper(new QueryClient())
    return render(
        <Wrapper>
            <CommentCountProvider initialCount={3}>
                <CommentCount unit='개' />
                <ul>
                    <CommentRow comment={{ ...COMMENT, ...comment }} viewer={viewer} />
                </ul>
            </CommentCountProvider>
        </Wrapper>,
    )
}

const press = (name: string) => act(async () => fireEvent.click(screen.getByRole('button', { name })))
const getSecretBox = () => screen.getByRole('checkbox', { name: '비밀 댓글' })
const readButtonNames = () => screen.queryAllByRole('button').map((button) => button.getAttribute('aria-label'))
const openManageMenu = () => act(async () => fireEvent.keyDown(screen.getByRole('button', { name: '홍길동 님의 댓글 관리' }), { key: 'ArrowDown' }))
const selectItem = (name: string) => act(async () => fireEvent.click(screen.getByRole('menuitem', { name })))

beforeEach(() => [updateComment, deleteComment, adminDeleteComment, adminHideComment].forEach((fake) => fake.mockClear()))

describe('보이는 동작', () => {
    test('손님과 남에게는 없고 작성자에게는 수정과 삭제, 관리자에게는 남의 댓글의 메뉴만 있다', () => {
        const readFor = (viewer: typeof AUTHOR | null, userId = COMMENT.userId) => {
            const { unmount } = renderRow({ userId }, viewer)
            const names = readButtonNames()
            unmount()
            return names
        }

        expect(readFor(null)).toEqual([])
        expect(readFor({ id: 'user-2', isAdmin: false })).toEqual([])
        expect(readFor(AUTHOR)).toEqual(['댓글 수정', '댓글 삭제'])
        expect(readFor(ADMIN)).toEqual(['홍길동 님의 댓글 관리'])
        expect(readFor(ADMIN, ADMIN.id)).toEqual(['댓글 수정', '댓글 삭제'])
    })
})

describe('표시', () => {
    test('가려진 댓글과 작성자는 hub 가 준 값으로 정한다', () => {
        const { unmount } = renderRow({ isHide: true, isMasked: true, comment: '', isAuthor: true })
        expect(screen.getByText('비밀글입니다.')).toBeDefined()
        expect(screen.getByText('작성자')).toBeDefined()
        unmount()

        renderRow({ isHide: true, isMasked: false, userId: OWNER_USER_ID, isAuthor: false })
        expect(screen.getByText('첫 댓글')).toBeDefined()
        expect(screen.queryByText('작성자')).toBeNull()
    })

    test('hub 가 값을 주지 않으면 빈 비밀 본문과 주인의 id 로 정한다', () => {
        renderRow({ isHide: true, comment: '', userId: OWNER_USER_ID })
        expect(screen.getByText('비밀글입니다.')).toBeDefined()
        expect(screen.getByText('작성자')).toBeDefined()
    })

    test('고친 댓글에만 수정됨이 있다', () => {
        const { unmount } = renderRow()
        expect(screen.queryByText('수정됨')).toBeNull()
        unmount()

        renderRow({ updatedAt: '2026-12-25T01:00:00.000Z' })
        expect(screen.getByText('수정됨')).toBeDefined()
    })
})

describe('고치기', () => {
    test('관리자가 가린 댓글은 비밀 댓글이 꺼져 있고 본문만 보낸다', async () => {
        renderRow({ isHide: true, isModerated: true, isSecret: false, isMasked: false }, AUTHOR)
        await press('댓글 수정')
        expect(getSecretBox().getAttribute('aria-checked')).toBe('false')

        fireEvent.change(screen.getByRole('textbox', { name: '댓글' }), { target: { value: '고친 댓글' } })
        await press('수정')

        expect(updateComment.mock.calls).toEqual([[1, 7, { comment: '고친 댓글' }]])
        await waitFor(() => expect(screen.queryByRole('textbox')).toBeNull())
        expect(showSuccess).toHaveBeenCalledWith('댓글이 수정되었습니다')
    })

    test('비밀 여부만 바꾸면 그 값만 보낸다', async () => {
        renderRow({ isHide: true, isSecret: true }, AUTHOR)
        await press('댓글 수정')
        expect(getSecretBox().getAttribute('aria-checked')).toBe('true')
        await act(async () => fireEvent.click(getSecretBox()))
        await press('수정')

        expect(updateComment.mock.calls).toEqual([[1, 7, { isHide: false }]])
    })

    test('실패하면 쓴 글을 남기고 취소하면 보내지 않는다', async () => {
        updateComment.mockResolvedValueOnce(createActionFailure(new ApiError('UNAUTHORIZED')))
        renderRow({}, AUTHOR)
        await press('댓글 수정')
        fireEvent.change(screen.getByRole('textbox'), { target: { value: '고친 댓글' } })
        await press('수정')

        await waitFor(() => expect(showError.mock.calls).toEqual([['로그인이 풀렸습니다. 다시 로그인해 주세요']]))
        expect(screen.getByRole<HTMLTextAreaElement>('textbox').value).toBe('고친 댓글')

        await press('취소')
        expect(screen.getByText('첫 댓글')).toBeDefined()
        expect(updateComment).toHaveBeenCalledTimes(1)
    })
})

describe('지우기와 관리', () => {
    test('내 댓글은 확인한 뒤 작성자의 주소로 지우고 수를 줄인다', async () => {
        renderRow({}, AUTHOR)
        await press('댓글 삭제')
        await press('취소')
        expect(deleteComment).not.toHaveBeenCalled()

        await press('댓글 삭제')
        expect(screen.getByRole('alertdialog').textContent).toContain('이 댓글을 삭제하시겠습니까?')
        await press('삭제')

        await waitFor(() => expect(showSuccess).toHaveBeenCalledWith('댓글이 삭제되었습니다'))
        expect(deleteComment.mock.calls).toEqual([[1, 7]])
        expect(adminDeleteComment).not.toHaveBeenCalled()
        expect(screen.getByText('2').parentElement?.textContent).toBe('2개')
    })

    test('지우지 못하면 수를 그대로 두고 이유를 알린다', async () => {
        deleteComment.mockResolvedValueOnce(createActionFailure(new ApiError('BLOG_COMMENT_NOT_FOUND')))
        renderRow({}, AUTHOR)
        await press('댓글 삭제')
        await press('삭제')

        await waitFor(() => expect(showError.mock.calls).toEqual([['이미 삭제되었거나 고칠 수 없는 댓글입니다']]))
        await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull())
        expect(screen.getByText('3').parentElement?.textContent).toBe('3개')
    })

    test('관리자는 남의 댓글을 관리용 주소로 비밀로 바꾸고 지운다', async () => {
        renderRow({}, ADMIN)
        await openManageMenu()
        await selectItem('비밀로 전환')
        await waitFor(() => expect(showSuccess).toHaveBeenCalledTimes(1))
        expect(adminHideComment.mock.calls).toEqual([[1, 7, true]])

        await openManageMenu()
        await selectItem('삭제')
        expect(screen.getByRole('alertdialog').textContent).toContain('홍길동 님의 댓글을 삭제하시겠습니까?')
        await press('삭제')
        await waitFor(() => expect(adminDeleteComment.mock.calls).toEqual([[1, 7]]))
        expect(deleteComment).not.toHaveBeenCalled()
    })
})
