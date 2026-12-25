import { afterEach, beforeEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import * as navigation from 'next/navigation'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import type { AdminSiteSettings, SiteSettingsSaveRequest } from '@entities/site-settings/site-settings.schema'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { SITE_SETTINGS } from '@tests/support/site-settings-form'
import { createDataResponse, stubHub } from '@tests/support/stub-hub'

const saveSiteSettingsAction = mock<(request: SiteSettingsSaveRequest) => Promise<unknown>>()
const leaveForLogin = mock()

mock.module('next/navigation', () => ({ ...navigation, useRouter: () => ({ push: mock() }) }))
mock.module('@entities/site-settings/site-settings.action', () => ({ saveSiteSettingsAction }))
mock.module('@widgets/gumyo/session-end/leave-for-login', () => ({ leaveForLogin }))
const toast = setUpFakeToast()

const { SiteSettingsEditor } = await import('@widgets/gumyo/site-settings/site-settings-editor.client')

const createInvalid = (id: number, label: string, changes: object = {}) => ({
    id,
    slug: `link-${id}`,
    section: 'tools',
    label,
    href: 'javascript:alert(1)',
    icon: 'link',
    sortOrder: 10,
    isHide: false,
    reason: 'href',
    ...changes,
})

const SETTINGS: AdminSiteSettings = {
    ...SITE_SETTINGS,
    invalid: [createInvalid(8, '옛 주소'), createInvalid(9, '옛 아이콘', { href: 'https://old.example.com', icon: 'rocket', reason: 'icon' })],
}
const createFailure = (code: string, status: number) => ({ success: false, error: { code, message: code, status } })

const succeed = async ({ profile }: SiteSettingsSaveRequest) => {
    const { about, tools } = SITE_SETTINGS
    return { success: true, data: { version: 'v2', profile, about, tools } }
}

beforeEach(() => {
    leaveForLogin.mockReset()
    saveSiteSettingsAction.mockReset()
    saveSiteSettingsAction.mockImplementation(succeed)
})

afterEach(() => mock.restore())

const getButton = (name: string | RegExp) => screen.getByRole<HTMLButtonElement>('button', { name })
const press = async (name: string | RegExp) => act(async () => fireEvent.click(getButton(name)))
const typeName = (value: string) => fireEvent.change(screen.getByRole('textbox', { name: '이름' }), { target: { value } })
const confirmDelete = async () => act(async () => fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: '삭제' })))

const openEditor = async (canDelete = true) => {
    render(
        <TooltipProvider>
            <SiteSettingsEditor initial={SETTINGS} canDelete={canDelete} />
        </TooltipProvider>,
        { wrapper: createQueryWrapper(new QueryClient()) },
    )
    await press(/^규칙에 어긋난 링크/)
}

test('이유와 주소를 글자로 보이고 상세로 가는 칸을 둔다', async () => {
    await openEditor()

    expect(screen.getByText('쓸 수 없는 주소 · 도구 · javascript:alert(1)').closest('a')).toBeNull()
    expect(screen.getByText('없는 아이콘: rocket · 도구 · https://old.example.com')).toBeTruthy()
    expect(screen.getByRole('link', { name: '옛 주소 고치기' }).getAttribute('href')).toBe('/admin/blog/links/8')
})

test('저장하면 어긋난 링크를 지우라고 보내지 않고 목록에 남긴다', async () => {
    await openEditor()
    typeName('김하늘')
    expect([getButton('옛 주소 고치기').disabled, getButton('옛 주소 삭제').disabled]).toEqual([true, true])
    expect(screen.getByText(/먼저 저장하거나 되돌리세요/)).toBeTruthy()

    await press('저장')
    await waitFor(() => expect(getButton('옛 주소 삭제').disabled).toBe(false))
    expect(saveSiteSettingsAction.mock.calls[0]?.[0]).not.toHaveProperty('removeInvalidIds')
    expect(getButton('옛 아이콘 삭제')).toBeTruthy()
})

test('확인한 뒤 고른 링크만 지우고 다음 저장은 새 버전을 보낸다', async () => {
    await openEditor()
    await press('옛 주소 삭제')
    expect(saveSiteSettingsAction).not.toHaveBeenCalled()
    await confirmDelete()

    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull())
    const request = saveSiteSettingsAction.mock.calls[0]?.[0]
    expect(request).toMatchObject({ version: 'v1', removeInvalidIds: [8], profile: SITE_SETTINGS.profile ?? {} })
    expect([request?.about.map(({ id }) => id), request?.tools.map(({ id }) => id), request?.force]).toEqual([[1, 2], [3], undefined])
    expect([screen.queryByText('옛 주소'), getButton('옛 아이콘 삭제').disabled]).toEqual([null, false])

    typeName('김하늘')
    await press('저장')
    await waitFor(() => expect(saveSiteSettingsAction).toHaveBeenCalledTimes(2))
    expect(saveSiteSettingsAction.mock.calls[1]?.[0].version).toBe('v2')
})

test('다른 곳에서 바뀌었으면 지우지 않고 최신 내용을 보인다', async () => {
    saveSiteSettingsAction.mockResolvedValue(createFailure('BLOG_SITE_LINK_CONFLICT', 409))
    stubHub(() => createDataResponse({ ...SETTINGS, version: 'latest', invalid: [createInvalid(8, '바뀐 이름')] }))
    await openEditor()
    await press('옛 주소 삭제')
    await confirmDelete()

    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull())
    expect(getButton('바뀐 이름 삭제')).toBeTruthy()
    expect([saveSiteSettingsAction.mock.calls.length, toast.showError.mock.calls.length, toast.showSuccess.mock.calls.length]).toEqual([1, 1, 0])
})

test('삭제에 실패하면 확인 창과 목록을 남긴다', async () => {
    saveSiteSettingsAction.mockResolvedValue(createFailure('FORBIDDEN', 403))
    await openEditor()
    await press('옛 주소 삭제')
    await confirmDelete()

    await waitFor(() => expect(toast.showError).toHaveBeenCalledWith('권한이 없습니다.'))
    expect(screen.getByRole('alertdialog')).toBeTruthy()
    expect(screen.getByText('옛 주소')).toBeTruthy()
})

test('취소하면 누른 버튼으로, 지우면 목록의 머리로 초점이 간다', async () => {
    await openEditor()
    getButton('옛 주소 삭제').focus()
    await press('옛 주소 삭제')
    await press('취소')
    await waitFor(() => expect(document.activeElement === getButton('옛 주소 삭제')).toBe(true))

    await press('옛 주소 삭제')
    await confirmDelete()
    await waitFor(() => expect(document.activeElement === getButton(/^규칙에 어긋난 링크/)).toBe(true))
})

test('삭제 권한이 없으면 삭제 버튼이 없다', async () => {
    await openEditor(false)

    expect(screen.queryByRole('button', { name: '옛 주소 삭제' })).toBeNull()
})

test('저장할 때 세션이 끝났으면 입력을 남기고 로그인으로 보낸다', async () => {
    saveSiteSettingsAction.mockResolvedValue(createFailure('UNAUTHORIZED', 401))
    await openEditor()
    typeName('김하늘')
    await press('저장')

    await waitFor(() => expect(leaveForLogin).toHaveBeenCalledWith('admin'))
    expect(screen.getByRole<HTMLInputElement>('textbox', { name: '이름' }).value).toBe('김하늘')
})
