import { beforeEach, expect, mock, test } from 'bun:test'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { AdminSiteSettings, SiteSettingsSaveRequest } from '@entities/site-settings/site-settings.schema'
import { type ActionResult, createActionFailure } from '@shared/api/action-result'
import { ApiError } from '@shared/api/api-error'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { SITE_SETTINGS } from '@tests/support/site-settings-form'

const LATEST = { ...SITE_SETTINGS, version: 'v9' }

const save = mock<(request: SiteSettingsSaveRequest) => Promise<ActionResult<AdminSiteSettings>>>(async ({ profile }) => ({
    success: true,
    data: { ...SITE_SETTINGS, version: 'v2', profile },
}))
const fetchLatest = mock(async () => LATEST)
const push = mock()
const { showSuccess, showError } = setUpFakeToast()

const navigation = await import('next/navigation')
mock.module('next/navigation', () => ({ ...navigation, useRouter: () => ({ push }) }))
mock.module('@entities/site-settings/site-settings.action', () => ({ saveSiteSettingsAction: save }))
mock.module('@entities/site-settings/site-settings.client', () => ({ fetchAdminSiteSettings: fetchLatest }))

const { BlogSettingsForm } = await import('@widgets/blog/site-settings/blog-settings-form.client')

const renderForm = () =>
    render(
        <TooltipProvider>
            <a href='/article'>글 목록</a>
            <BlogSettingsForm initial={SITE_SETTINGS} />
        </TooltipProvider>,
    )

const getTagline = () => screen.getByRole<HTMLInputElement>('textbox', { name: '한 줄 소개' })
const typeTagline = (value: string) => fireEvent.change(getTagline(), { target: { value } })
const press = (name: string) => act(async () => fireEvent.click(screen.getByRole('button', { name })))
const failSave = (code: string) => save.mockResolvedValueOnce(createActionFailure(new ApiError(code)))

beforeEach(() => [save, fetchLatest, push].forEach((fake) => fake.mockClear()))

test('읽은 version 과 함께 저장하고 알린다', async () => {
    renderForm()
    typeTagline('새 소개')
    await press('저장')

    await waitFor(() => expect(showSuccess.mock.calls).toEqual([['사이트 설정을 저장했습니다']]))
    expect(save.mock.calls.map(([{ version, profile }]) => [version, profile.tagline])).toEqual([['v1', '새 소개']])
})

test('충돌하면 입력을 남기고, 덮어쓰면 최신 version 으로 다시 저장한다', async () => {
    failSave('BLOG_SITE_LINK_CONFLICT')
    renderForm()
    typeTagline('내 소개')
    await press('저장')
    await screen.findByText('다른 곳에서 바뀌었습니다')
    expect(getTagline().value).toBe('내 소개')

    await press('내 내용으로 덮어쓰기')
    await waitFor(() => expect(save).toHaveBeenCalledTimes(2))
    expect(save.mock.calls[1]?.[0]).toMatchObject({ version: 'v9', force: true, profile: { tagline: '내 소개' } })
})

test('충돌한 뒤 최신 내용을 불러오면 입력을 바꾼다', async () => {
    failSave('BLOG_SITE_LINK_CONFLICT')
    renderForm()
    typeTagline('내 소개')
    await press('저장')
    await press('최신 내용 불러오기')

    await waitFor(() => expect(showSuccess.mock.calls).toEqual([['최신 내용을 불러왔습니다']]))
    expect(getTagline().value).toBe('화면')
})

test('권한이 없으면 까닭을 알리고 입력을 남긴다', async () => {
    failSave('FORBIDDEN')
    renderForm()
    typeTagline('내 소개')
    await press('저장')

    await waitFor(() => expect(showError.mock.calls).toEqual([['사이트 설정을 바꿀 권한이 없습니다.']]))
    expect(getTagline().value).toBe('내 소개')
})

test('저장하지 않고 링크를 누르면 묻고, 나가기를 골라야 옮긴다', async () => {
    renderForm()
    typeTagline('내 소개')
    await act(async () => fireEvent.click(screen.getByRole('link', { name: '글 목록' })))
    await screen.findByRole('alertdialog', { name: '저장하지 않고 나갈까요?' })
    expect(push).not.toHaveBeenCalled()

    await press('나가기')
    expect(push.mock.calls).toEqual([['/article']])
})
