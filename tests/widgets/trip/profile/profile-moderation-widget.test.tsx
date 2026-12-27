import { beforeEach, describe, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import * as nextNavigation from 'next/navigation'
import { type ActionResult, createActionFailure } from '@shared/api/action-result'
import { ApiError } from '@shared/api/api-error'
import ko from '@shared/trip/messages/ko.json'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { mockNextIntl } from '@tests/support/next-intl'
import type { ProfileModerationWidgetProps } from '@widgets/trip/profile/profile-moderation-widget'

type UserAction = (userId: string) => Promise<ActionResult<{ userId: string }>>

const createUserAction = () => mock<UserAction>()
const succeed: UserAction = async (userId) => ({ success: true, data: { userId } })

const actions = {
    banUserAction: createUserAction(),
    unbanUserAction: createUserAction(),
    blockUserAction: createUserAction(),
    unblockUserAction: createUserAction(),
}
const refresh = mock()

mock.module('next/navigation', () => ({ ...nextNavigation, useRouter: () => ({ refresh }) }))
mock.module('@entities/trip/report/report.action', () => ({
    banUserAction: actions.banUserAction,
    banReportedUserAction: mock(),
    dismissReportAction: mock(),
    hideReportTargetAction: mock(),
    reopenReportAction: mock(),
    restorePostAction: mock(),
    submitReportAction: mock(),
    unbanUserAction: actions.unbanUserAction,
}))
mock.module('@entities/trip/community/community.action', () => ({
    updateCommentAction: mock(),
    blockUserAction: actions.blockUserAction,
    unblockUserAction: actions.unblockUserAction,
    acceptCommentAction: mock(),
    createCommentAction: mock(),
    createPostAction: mock(),
    deleteCommentAction: mock(),
    deletePostAction: mock(),
    togglePostLikeAction: mock(),
    updatePostAction: mock(),
}))
mockNextIntl(ko)

const { showError } = setUpFakeToast()
const { ProfileModerationWidget } = await import('@widgets/trip/profile/profile-moderation-widget')

const { admin, moderation, post } = ko.community
const USER_ID = 'local-user-0003'

const renderWidget = (props: Partial<ProfileModerationWidgetProps> = {}) =>
    render(<ProfileModerationWidget userId={USER_ID} name='지연' isBlocked={false} canSuspend={false} isSuspended={false} {...props} />, {
        wrapper: createQueryWrapper(new QueryClient()),
    })
const openMenu = () => {
    fireEvent.keyDown(screen.getByRole('button', { name: /지연/ }), { key: 'Enter' })
    return screen.getAllByRole('menuitem').map(({ textContent }) => textContent)
}
const choose = (name: string) => fireEvent.click(screen.getByRole('menuitem', { name }))
const confirm = (name: string) => fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name }))

beforeEach(() => {
    refresh.mockReset()
    Object.values(actions).forEach((action) => {
        action.mockReset()
        action.mockImplementation(succeed)
    })
})

describe('ProfileModerationWidget', () => {
    test('이용 정지는 관리자의 메뉴에만 있다', () => {
        const { unmount } = renderWidget()
        expect(openMenu()).toEqual([moderation.report, moderation.block])
        unmount()

        renderWidget({ canSuspend: true })
        expect(openMenu()).toEqual([moderation.report, moderation.block, admin.suspend])
    })

    test('정지한 계정에는 이용 정지 대신 정지 해제를 보이고, 풀면 화면을 다시 읽는다', async () => {
        renderWidget({ canSuspend: true, isSuspended: true })
        expect(openMenu()).toEqual([moderation.report, moderation.unban, moderation.block])

        choose(moderation.unban)
        await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1))
        expect(actions.unbanUserAction.mock.calls).toEqual([[USER_ID]])
        expect(actions.banUserAction).not.toHaveBeenCalled()
    })

    test('정지하면 화면을 다시 읽어 메뉴를 맞춘다', async () => {
        renderWidget({ canSuspend: true })
        openMenu()
        choose(admin.suspend)
        confirm(admin.suspend)

        await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1))
        expect(actions.banUserAction.mock.calls).toEqual([[USER_ID]])
    })

    test('차단은 번역한 문구로 확인한 뒤에 보내고 화면을 다시 읽는다', async () => {
        renderWidget()
        openMenu()
        choose(moderation.block)
        expect(screen.getByRole('alertdialog', { name: post.blockTitle })).toBeDefined()
        expect(screen.getByText(post.blockDescription)).toBeDefined()
        expect(actions.blockUserAction).not.toHaveBeenCalled()

        confirm(post.block)
        await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1))
        expect(actions.blockUserAction.mock.calls).toEqual([[USER_ID]])
    })

    test('차단한 사람에게는 차단 대신 차단 해제 버튼을 보인다', async () => {
        renderWidget({ isBlocked: true })
        fireEvent.click(screen.getByRole('button', { name: moderation.unblock }))

        await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1))
        expect(actions.unblockUserAction.mock.calls).toEqual([[USER_ID]])
        expect(openMenu()).toEqual([moderation.report])
    })

    test('신고를 고르면 신고 창을 연다', () => {
        renderWidget()
        openMenu()
        choose(moderation.report)

        expect(screen.getByRole('dialog', { name: moderation.report })).toBeDefined()
    })

    test('이용 정지는 이름을 보이며 확인하고, 실패하면 창을 열어 둔다', async () => {
        actions.banUserAction.mockImplementation(async () => createActionFailure(new ApiError('FORBIDDEN')))
        renderWidget({ canSuspend: true })
        openMenu()
        choose(admin.suspend)
        expect(screen.getByText(admin.suspendDescription.replace('{name}', '지연'))).toBeDefined()
        expect(actions.banUserAction).not.toHaveBeenCalled()

        confirm(admin.suspend)
        await waitFor(() => expect(showError).toHaveBeenCalledWith(ko.error.forbidden))
        expect(actions.banUserAction.mock.calls).toEqual([[USER_ID]])
        expect(screen.getByRole('alertdialog', { name: admin.suspendTitle })).toBeDefined()
    })
})
