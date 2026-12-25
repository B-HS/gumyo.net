import { beforeEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import * as navigation from 'next/navigation'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import type { AdminSiteSettings, SiteSettingsSaveRequest } from '@entities/site-settings/site-settings.schema'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { SITE_SETTINGS } from '@tests/support/site-settings-form'

const replace = mock()
const saveSiteSettingsAction = mock<(request: SiteSettingsSaveRequest) => Promise<unknown>>()
const fetchAdminSiteSettings = mock<() => Promise<AdminSiteSettings>>()

mock.module('next/navigation', () => ({ ...navigation, useRouter: () => ({ push: mock(), replace }) }))
mock.module('@entities/site-settings/site-settings.action', () => ({ saveSiteSettingsAction }))
mock.module('@entities/site-settings/site-settings.client', () => ({ fetchAdminSiteSettings }))
const toast = setUpFakeToast()

const { SiteLinkEditor } = await import('@widgets/gumyo/site-link-detail/site-link-editor.client')

const CONFLICT = { success: false, error: { code: 'BLOG_SITE_LINK_CONFLICT', message: 'conflict', status: 409 } }
const INVALID = {
    id: 9,
    slug: 'old',
    section: 'tools',
    label: '옛 도구',
    href: 'https://old.example.com',
    icon: 'ghost',
    sortOrder: 5,
    isHide: false,
    reason: 'icon',
}

const toSaved = ({ profile, about, tools }: SiteSettingsSaveRequest) => {
    const toLink = (link: SiteSettingsSaveRequest['about'][number], index: number) => ({
        ...link,
        id: link.id ?? 100,
        slug: 'link',
        sortOrder: index,
    })
    return { success: true, data: { version: 'v2', profile, about: about.map(toLink), tools: tools.map(toLink) } }
}

beforeEach(() => {
    ;[replace, saveSiteSettingsAction, fetchAdminSiteSettings].forEach((fake) => fake.mockReset())
    saveSiteSettingsAction.mockImplementation(async (request) => toSaved(request))
})

const open = (linkId: number, props: { settings?: AdminSiteSettings; canWrite?: boolean; canDelete?: boolean } = {}) =>
    render(
        <TooltipProvider>
            <SiteLinkEditor settings={SITE_SETTINGS} linkId={linkId} canWrite canDelete {...props} />
        </TooltipProvider>,
        { wrapper: createQueryWrapper(new QueryClient()) },
    )

const getInput = (name: string) => screen.getByRole<HTMLInputElement>('textbox', { name })
const type = async (name: string, value: string) => act(async () => fireEvent.change(getInput(name), { target: { value } }))
const pick = async (section: string) =>
    act(async () => fireEvent.change(screen.getByRole('combobox', { name: '구역' }), { target: { value: section } }))
const press = async (name: string) => act(async () => fireEvent.click(screen.getByRole('button', { name })))
const readRequest = (call = 0) => saveSiteSettingsAction.mock.calls[call]![0]

test('소개의 mailto 링크를 도구로 옮기면 보내지 않고 주소 칸에 이유를 보인다', async () => {
    open(2)
    await pick('tools')
    await press('저장')

    expect(await screen.findByText('https:// 로 시작하는 주소를 입력하세요.')).toBeTruthy()
    expect(document.activeElement === getInput('주소')).toBe(true)
    expect(saveSiteSettingsAction).not.toHaveBeenCalled()

    await pick('about')
    await waitFor(() => expect(getInput('주소').getAttribute('aria-invalid')).toBeNull())
})

test('저장한 뒤 다음 저장은 새 버전을 보낸다', async () => {
    open(1)
    await type('이름', ' 저장소 ')
    await press('저장')
    await screen.findByText(/^저장됨/)
    expect([getInput('이름').value, readRequest().version, readRequest().about[0]?.label]).toEqual(['저장소', 'v1', '저장소'])

    await type('이름', '코드')
    await press('저장')
    await waitFor(() => expect(saveSiteSettingsAction).toHaveBeenCalledTimes(2))
    expect(readRequest(1).version).toBe('v2')
    expect(replace).not.toHaveBeenCalled()
})

test('충돌하면 입력을 남기고 덮어쓰기는 최신 설정에서 이 링크만 바꾼다', async () => {
    saveSiteSettingsAction.mockResolvedValueOnce(CONFLICT)
    const [first, second] = SITE_SETTINGS.about
    fetchAdminSiteSettings.mockResolvedValue({
        ...SITE_SETTINGS,
        version: 'latest',
        about: [
            { ...first!, label: '다른 탭' },
            { ...second!, label: '다른 탭의 메일' },
        ],
    })
    open(1)
    await type('이름', '내 이름')
    await press('저장')

    await screen.findByText('다른 곳에서 먼저 고쳤습니다')
    expect(getInput('이름').value).toBe('내 이름')

    await press('내 내용으로 덮어쓰기')
    await waitFor(() => expect(saveSiteSettingsAction).toHaveBeenCalledTimes(2))
    expect([readRequest(1).version, readRequest(1).force, readRequest(1).about.map(({ label }) => label)]).toEqual([
        'latest',
        true,
        ['내 이름', '다른 탭의 메일'],
    ])
    await waitFor(() => expect(screen.queryByText('다른 곳에서 먼저 고쳤습니다')).toBeNull())
    expect(document.activeElement === getInput('이름')).toBe(true)
})

test('충돌 뒤 다시 불러오면 최신 값으로 바뀌고, 지워진 링크면 알린다', async () => {
    saveSiteSettingsAction.mockResolvedValue(CONFLICT)
    fetchAdminSiteSettings.mockResolvedValueOnce({ ...SITE_SETTINGS, about: [{ ...SITE_SETTINGS.about[0]!, label: '다른 탭' }] })
    fetchAdminSiteSettings.mockResolvedValueOnce({ ...SITE_SETTINGS, about: [] })
    open(1)
    await type('이름', '내 이름')
    await press('저장')
    await press('다시 불러오기')
    await waitFor(() => expect(getInput('이름').value).toBe('다른 탭'))

    await type('이름', '또 고침')
    await press('저장')
    await press('다시 불러오기')
    expect(await screen.findByText('링크를 찾을 수 없습니다')).toBeTruthy()
})

test('저장에 실패해도 입력이 남는다', async () => {
    saveSiteSettingsAction.mockResolvedValue({ success: false, error: { code: 'FORBIDDEN', message: 'no', status: 403 } })
    open(1)
    await type('이름', '내 이름')
    await press('저장')
    await screen.findByText('저장 실패')
    expect(getInput('이름').value).toBe('내 이름')
    expect(toast.showError.mock.calls[0]?.[0]).toBe('권한이 없습니다.')
})

test('어긋난 링크를 고치면 새 번호의 주소로 옮긴다', async () => {
    open(9, { settings: { ...SITE_SETTINGS, invalid: [INVALID] } })
    expect(screen.getByText('규칙에 어긋나 블로그에 보이지 않는 링크입니다')).toBeTruthy()

    await type('이름', '새 도구')
    await press('저장')
    expect(await screen.findByText('아이콘을 고르세요.')).toBeTruthy()
    expect(saveSiteSettingsAction).not.toHaveBeenCalled()

    await act(async () => fireEvent.click(screen.getByRole('combobox', { name: /^아이콘/ })))
    await act(async () => fireEvent.click(screen.getByRole('option', { name: 'wrench' })))
    await press('저장')
    await waitFor(() => expect(replace).toHaveBeenCalledWith('/admin/blog/links/100'))
    expect([readRequest().removeInvalidIds, readRequest().tools.at(-1)]).toEqual([
        [9],
        { id: null, label: '새 도구', href: 'https://old.example.com', icon: 'wrench', isHide: false },
    ])
})

test('삭제는 묻고 나서 그 링크만 빼고 목록으로 간다', async () => {
    open(2)
    await press('삭제')
    expect(saveSiteSettingsAction).not.toHaveBeenCalled()
    await act(async () => fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: '삭제' })))

    await waitFor(() => expect(replace).toHaveBeenCalledWith('/admin/blog/links'))
    expect([readRequest().about.map(({ id }) => id), readRequest().tools.map(({ id }) => id)]).toEqual([[1], [3]])
})

test('권한이 없으면 저장과 삭제가 없고, 없는 번호는 알린다', () => {
    const { unmount } = open(1, { canWrite: false, canDelete: false })
    expect([screen.queryByRole('button', { name: '저장' }), screen.queryByRole('button', { name: '삭제' })]).toEqual([null, null])
    expect(getInput('이름').disabled).toBe(true)
    unmount()

    open(77)
    expect(screen.getByText('링크를 찾을 수 없습니다')).toBeTruthy()
})
