import { beforeEach, describe, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { ReportCreateInput } from '@entities/trip/community/community.validate'
import { type ActionResult, createActionFailure } from '@shared/api/action-result'
import { ApiError } from '@shared/api/api-error'
import ko from '@shared/trip/messages/ko.json'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { mockNextIntl } from '@tests/support/next-intl'

const submitReportAction = mock<(input: ReportCreateInput) => Promise<ActionResult<{ id: string }>>>()
const blockUserAction = mock<(userId: string) => Promise<ActionResult<{ userId: string }>>>()

mock.module('@entities/trip/report/report.action', () => ({
    submitReportAction,
    banReportedUserAction: mock(),
    banUserAction: mock(),
    dismissReportAction: mock(),
    hideReportTargetAction: mock(),
    reopenReportAction: mock(),
    restorePostAction: mock(),
    unbanUserAction: mock(),
}))
mock.module('@entities/trip/community/community.action', () => ({
    updateCommentAction: mock(),
    blockUserAction,
    acceptCommentAction: mock(),
    createCommentAction: mock(),
    createPostAction: mock(),
    deleteCommentAction: mock(),
    deletePostAction: mock(),
    togglePostLikeAction: mock(),
    unblockUserAction: mock(),
    updatePostAction: mock(),
}))
mockNextIntl(ko)

const { showError, showSuccess } = setUpFakeToast()
const { BlockUserDialog } = await import('@features/trip/report/block-user-dialog')
const { ReportDialog } = await import('@features/trip/report/report-dialog')

const { report: labels, moderation, post } = ko.community
const USER_ID = 'local-user-0003'

const onOpenChange = mock()

const renderElement = (element: Parameters<typeof render>[0]) => render(element, { wrapper: createQueryWrapper(new QueryClient()) })
const renderDialog = () => renderElement(<ReportDialog open target={{ kind: 'user', targetId: USER_ID }} onOpenChange={onOpenChange} />)
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
const fillForm = (memo: string) => {
    fireEvent.change(screen.getByLabelText(labels.reasonLabel), { target: { value: 'spam' } })
    fireEvent.change(screen.getByLabelText(labels.memoLabel), { target: { value: memo } })
}

beforeEach(() => {
    onOpenChange.mockReset()
    submitReportAction.mockReset()
    submitReportAction.mockImplementation(async () => ({ success: true, data: { id: 'report-1' } }))
    blockUserAction.mockReset()
    blockUserAction.mockImplementation(async (userId) => ({ success: true, data: { userId } }))
})

describe('ReportDialog', () => {
    test('사유 없이 보내면 번역한 오류를 보이고 보내지 않는다', async () => {
        renderDialog()
        press(moderation.report)

        expect((await screen.findByRole('alert')).textContent).toBe(ko.validation.reportReasonRequired)
        expect(submitReportAction).not.toHaveBeenCalled()
    })

    test('UUID 가 아닌 사용자도 신고하고, 저장된 뒤에 닫는다', async () => {
        renderDialog()
        fillForm('  도배  ')
        press(moderation.report)

        await waitFor(() => expect(onOpenChange.mock.calls).toEqual([[false]]))
        expect(submitReportAction.mock.calls).toEqual([[{ kind: 'user', targetId: USER_ID, reason: 'spam', memo: '도배' }]])
        expect(showSuccess).toHaveBeenCalledWith(ko.community.toast.reportSubmitted)
    })

    test('빈 메모는 null 로 보낸다', async () => {
        renderDialog()
        fillForm('   ')
        press(moderation.report)

        await waitFor(() => expect(submitReportAction.mock.calls[0]?.[0].memo).toBeNull())
    })

    test('실패하면 열어 두고 고른 사유와 메모를 남긴다', async () => {
        submitReportAction.mockImplementation(async () => createActionFailure(new ApiError('VALIDATION_ERROR', 'error.reportDuplicate')))
        renderDialog()
        fillForm('다시 보낼 메모')
        press(moderation.report)

        await waitFor(() => expect(showError).toHaveBeenCalledWith(ko.error.reportDuplicate))
        expect(onOpenChange).not.toHaveBeenCalled()
        expect(screen.getByLabelText<HTMLSelectElement>(labels.reasonLabel).value).toBe('spam')
        expect(screen.getByLabelText<HTMLTextAreaElement>(labels.memoLabel).value).toBe('다시 보낼 메모')
    })
})

describe('BlockUserDialog', () => {
    const onBlocked = mock()
    const renderBlockDialog = () => renderElement(<BlockUserDialog open userId={USER_ID} onOpenChange={onOpenChange} onBlocked={onBlocked} />)

    beforeEach(() => onBlocked.mockReset())

    test('번역한 문구로 묻고, 차단한 뒤에 알리고 닫는다', async () => {
        renderBlockDialog()
        expect(screen.getByRole('alertdialog', { name: post.blockTitle })).toBeDefined()
        expect(screen.getByText(post.blockDescription)).toBeDefined()
        press(post.block)

        await waitFor(() => expect(onOpenChange.mock.calls).toEqual([[false]]))
        expect(blockUserAction.mock.calls).toEqual([[USER_ID]])
        expect(onBlocked).toHaveBeenCalledTimes(1)
    })

    test('실패하면 열어 두고 차단했다고 알리지 않는다', async () => {
        blockUserAction.mockImplementation(async () => createActionFailure(new ApiError('VALIDATION_ERROR', 'error.cannotBlockSelf')))
        renderBlockDialog()
        press(post.block)

        await waitFor(() => expect(showError).toHaveBeenCalledWith(ko.error.cannotBlockSelf))
        expect(onOpenChange).not.toHaveBeenCalled()
        expect(onBlocked).not.toHaveBeenCalled()
    })
})
