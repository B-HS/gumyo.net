import { beforeEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import * as navigation from 'next/navigation'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import type { ProfileSettings } from '@entities/trip/profile/profile.type'
import type { ProfileUpdateInput } from '@entities/trip/profile/profile.validate'
import type { UploadedImage } from '@entities/upload/upload.api'
import { SAVE_BAR_TEXT } from '@shared/constants/save-bar-text'
import type { ActionResult } from '@shared/api/action-result'
import ui from '@shared/messages/common/ko.json'
import ko from '@shared/trip/messages/ko.json'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { mockNextIntl } from '@tests/support/next-intl'
import type { ProfileSettingsWidgetProps } from '@widgets/trip/profile-settings/profile-settings-widget'

const { showError } = setUpFakeToast()
const { profile: labels, community, auth, error: errors } = ko

const SETTINGS: ProfileSettings = { name: '하늘', username: 'haneul', image: null, bannerUrl: null, bio: null }
const NEW_AVATAR: UploadedImage = { id: '00000000-0000-4000-8000-000000000001', url: 'https://images.example.test/avatar.png' }
const BLOCKED_USERS = [
    { id: 'user-1', name: '가람', username: 'garam', image: null },
    { id: 'user-2', name: '나래', username: null, image: null },
]

const updateProfileAction = mock<(input: ProfileUpdateInput) => Promise<ActionResult<ProfileSettings>>>()
const changeUsernameAction = mock<(input: string) => Promise<ActionResult<ProfileSettings>>>()
const unblockUserAction = mock<(userId: string) => Promise<ActionResult<{ blockedId: string }>>>()
const uploadImage = mock<() => Promise<UploadedImage>>()
const refresh = mock()

mockNextIntl(ko)
mock.module('next/navigation', () => ({ ...navigation, useRouter: () => ({ refresh, push: mock() }), usePathname: () => '/', useParams: () => ({}) }))
mock.module('@shared/i18n/navigation', () => ({
    Link: 'a',
    useRouter: () => ({ refresh }),
}))
mock.module('@entities/trip/profile/profile.action', () => ({ updateProfileAction, changeUsernameAction }))
mock.module('@entities/trip/community/community.action', () => ({
    updateCommentAction: mock(),
    unblockUserAction,
    acceptCommentAction: mock(),
    blockUserAction: mock(),
    createCommentAction: mock(),
    createPostAction: mock(),
    deleteCommentAction: mock(),
    deletePostAction: mock(),
    togglePostLikeAction: mock(),
    updatePostAction: mock(),
}))
mock.module('@entities/upload/upload.api', () => ({ uploadImage }))

const { ProfileSettingsWidget } = await import('@widgets/trip/profile-settings/profile-settings-widget')

const renderWidget = (props: Partial<ProfileSettingsWidgetProps> = {}) => {
    const QueryWrapper = createQueryWrapper(new QueryClient())
    return render(
        <TooltipProvider>
            <ProfileSettingsWidget settings={SETTINGS} blockedUsers={[]} isUploadEnabled {...props} />
        </TooltipProvider>,
        { wrapper: QueryWrapper },
    )
}

const getSaveButton = () => screen.getByRole<HTMLButtonElement>('button', { name: ui.save })
const getUsernameButton = () => screen.getByRole('button', { name: labels.username.submit })
const getImageButton = (label: string, action: string) => screen.getByRole<HTMLButtonElement>('button', { name: `${label} ${action}` })
const selectAvatar = () =>
    fireEvent.change(screen.getByLabelText(labels.form.avatar, { selector: 'input' }), {
        target: { files: [new File(['image'], 'avatar.png', { type: 'image/png' })] },
    })

beforeEach(() => {
    refresh.mockReset()
    updateProfileAction.mockReset().mockImplementation(async ({ name, bio, avatarUploadId }) => ({
        success: true,
        data: { ...SETTINGS, name, bio: bio ?? null, image: avatarUploadId ? NEW_AVATAR.url : null },
    }))
    changeUsernameAction.mockReset().mockImplementation(async (username) => ({ success: true, data: { ...SETTINGS, username } }))
    unblockUserAction.mockReset().mockImplementation(async (blockedId) => ({ success: true, data: { blockedId } }))
    uploadImage.mockReset().mockImplementation(async () => NEW_AVATAR)
})

test('이름만 바꾸면 사진은 건드리지 않고 저장한다', async () => {
    renderWidget({ settings: { ...SETTINGS, image: NEW_AVATAR.url } })
    expect(getSaveButton().disabled).toBe(true)

    fireEvent.change(screen.getByLabelText(labels.form.name), { target: { value: '바다' } })
    fireEvent.click(getSaveButton())

    await waitFor(() => expect(refresh).toHaveBeenCalled())
    expect(updateProfileAction.mock.calls).toEqual([[{ name: '바다', bio: null, avatarUploadId: undefined, bannerUploadId: undefined }]])
})

test('사진만 바꿔도 저장할 수 있고, 올리는 중에는 저장과 제거를 막는다', async () => {
    const upload = Promise.withResolvers<UploadedImage>()
    uploadImage.mockImplementation(() => upload.promise)
    renderWidget()

    fireEvent.change(screen.getByLabelText(labels.form.name), { target: { value: '바다' } })
    selectAvatar()
    await waitFor(() => expect(uploadImage).toHaveBeenCalled())
    expect(getSaveButton().disabled).toBe(true)
    expect(getImageButton(labels.form.avatar, labels.image.remove).disabled).toBe(true)
    fireEvent.change(screen.getByLabelText(labels.form.name), { target: { value: SETTINGS.name } })

    await act(async () => upload.resolve(NEW_AVATAR))
    await waitFor(() => expect(getSaveButton().disabled).toBe(false))
    fireEvent.click(getSaveButton())

    await waitFor(() => expect(refresh).toHaveBeenCalled())
    expect(updateProfileAction.mock.calls).toEqual([[{ name: SETTINGS.name, bio: null, avatarUploadId: NEW_AVATAR.id, bannerUploadId: undefined }]])
    await waitFor(() => expect(screen.getAllByRole('status').some(({ textContent }) => textContent?.includes(SAVE_BAR_TEXT.ko.saved))).toBe(true))
})

test('올리기를 쓸 수 없어도 있던 사진을 지우고, 되돌리면 지우지 않는다', async () => {
    renderWidget({ settings: { ...SETTINGS, image: NEW_AVATAR.url }, isUploadEnabled: false })
    expect(getImageButton(labels.form.avatar, labels.image.upload).disabled).toBe(true)

    fireEvent.click(getImageButton(labels.form.avatar, labels.image.remove))
    fireEvent.click(screen.getByRole('button', { name: SAVE_BAR_TEXT.ko.reset }))
    fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: SAVE_BAR_TEXT.ko.resetConfirm }))
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull())
    expect(getImageButton(labels.form.avatar, labels.image.remove).disabled).toBe(false)

    fireEvent.click(getImageButton(labels.form.avatar, labels.image.remove))
    fireEvent.click(getSaveButton())
    await waitFor(() => expect(updateProfileAction).toHaveBeenCalledTimes(1))
    expect(updateProfileAction.mock.calls[0][0].avatarUploadId).toBeNull()
})

test('사용자명은 지금 값을 보이고, 바뀌었을 때만 바로 저장한다', async () => {
    renderWidget()
    const input = screen.getByLabelText<HTMLInputElement>(auth.welcome.usernameLabel)
    expect(input.value).toBe('haneul')

    fireEvent.change(input, { target: { value: ' Haneul ' } })
    expect(getUsernameButton().getAttribute('aria-disabled')).toBe('true')

    fireEvent.change(input, { target: { value: 'bada' } })
    expect(getSaveButton().disabled).toBe(true)
    fireEvent.click(getUsernameButton())

    await waitFor(() => expect(refresh).toHaveBeenCalled())
    expect(changeUsernameAction.mock.calls).toEqual([['bada']])
    await waitFor(() => expect(getUsernameButton().getAttribute('aria-disabled')).toBe('true'))
})

test('이미 쓰는 사용자명이면 알리고 입력을 남긴다', async () => {
    changeUsernameAction.mockImplementation(async () => ({
        success: false,
        error: { code: 'VALIDATION_ERROR', status: 400, message: 'error.usernameTaken' },
    }))
    renderWidget()
    const input = screen.getByLabelText<HTMLInputElement>(auth.welcome.usernameLabel)
    fireEvent.change(input, { target: { value: 'bada' } })
    fireEvent.click(getUsernameButton())

    await waitFor(() => expect(showError.mock.calls).toEqual([[errors.usernameTaken]]))
    expect(input.value).toBe('bada')
})

test('차단 해제는 누른 사람의 버튼만 잠근다', async () => {
    const answer = Promise.withResolvers<ActionResult<{ blockedId: string }>>()
    unblockUserAction.mockImplementation(() => answer.promise)
    renderWidget({ blockedUsers: BLOCKED_USERS })
    const [first, second] = BLOCKED_USERS.map(({ name }) => screen.getByRole('button', { name: `${community.moderation.unblock}: ${name}` }))

    fireEvent.click(first)
    await waitFor(() => expect(first.getAttribute('aria-disabled')).toBe('true'))
    expect(second.getAttribute('aria-disabled')).not.toBe('true')
    expect(unblockUserAction.mock.calls).toEqual([['user-1']])

    await act(async () => answer.resolve({ success: true, data: { blockedId: 'user-1' } }))
    await waitFor(() => expect(refresh).toHaveBeenCalled())
})
