import { beforeEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QUERY_KEY } from '@shared/query/query-key'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'

type SignOutAnswer = { error: { status: number; message: string } | null }

const getSession = mock<() => Promise<{ data: unknown; error: null }>>()
const requestSignOut = mock<() => Promise<SignOutAnswer>>()
const [replace, refresh] = [mock(), mock()]

mock.module('@entities/auth/auth-client', () => ({ authClient: { getSession, signOut: requestSignOut } }))
mock.module('next/navigation', () => ({ useRouter: () => ({ replace, refresh }), usePathname: () => '/about' }))

const { showError } = setUpFakeToast()
const { AccountCell } = await import('@widgets/calendar/account-cell/account-cell')

const USER = { id: 'user-1', name: '김하늘', email: 'sky@example.com' }
const MENU_NAME = '계정 메뉴, 김하늘'
const EVENTS_KEY = QUERY_KEY.HUB_CALENDAR.EVENTS.RANGE('2026-12-01', '2026-12-31')

const renderCell = () => {
    const queryClient = new QueryClient()
    queryClient.setQueryData(EVENTS_KEY, ['일정'])
    queryClient.setQueryData(QUERY_KEY.AI.PROVIDERS, ['제공자'])
    const { container } = render(<AccountCell />, { wrapper: createQueryWrapper(queryClient) })
    return { queryClient, container }
}
const openMenu = async () => fireEvent.keyDown(await screen.findByRole('button', { name: MENU_NAME }), { key: 'Enter' })
const pressSignOut = async () => {
    await openMenu()
    await act(async () => fireEvent.click(screen.getByRole('menuitem', { name: '로그아웃' })))
}

beforeEach(() => {
    getSession.mockReset()
    getSession.mockResolvedValue({ data: { user: USER }, error: null })
    requestSignOut.mockReset()
    requestSignOut.mockResolvedValue({ error: null })
    replace.mockReset()
    refresh.mockReset()
})

test('세션을 알기 전에는 빈칸이고 비로그인이면 로그인 링크다', async () => {
    const { promise, resolve } = Promise.withResolvers<{ data: null; error: null }>()
    getSession.mockReturnValue(promise)
    const { container } = renderCell()
    expect(container.querySelector('[data-slot=login-cell]')?.getAttribute('aria-hidden')).toBe('true')
    expect(screen.queryByRole('link')).toBeNull()

    await act(async () => resolve({ data: null, error: null }))

    expect((await screen.findByRole('link', { name: '로그인' })).getAttribute('href')).toBe('/login')
})

test('로그인했으면 메뉴에서 캘린더를 열 수 있다', async () => {
    renderCell()
    await openMenu()

    expect(screen.getByRole('menuitem', { name: '캘린더 열기' }).getAttribute('href')).toBe('/calendar')
})

test('로그아웃하면 세션, 일정, AI 조회를 지우고 로그인 화면으로 간다', async () => {
    const { queryClient } = renderCell()
    await pressSignOut()

    await waitFor(() => expect(replace.mock.calls).toEqual([['/login']]))
    expect(refresh).toHaveBeenCalledTimes(1)
    expect(queryClient.getQueryData(QUERY_KEY.AUTH.SESSION)).toBeNull()
    expect(queryClient.getQueryData(EVENTS_KEY)).toBeUndefined()
    expect(queryClient.getQueryData(QUERY_KEY.AI.PROVIDERS)).toBeUndefined()
})

test('로그아웃이 거절되면 알리고 화면과 조회를 그대로 둔다', async () => {
    requestSignOut.mockResolvedValue({ error: { status: 500, message: 'failed' } })
    const { queryClient } = renderCell()
    await pressSignOut()

    await waitFor(() => expect(showError.mock.calls).toEqual([['로그아웃하지 못했습니다.']]))
    expect(replace).not.toHaveBeenCalled()
    expect(queryClient.getQueryData<string[]>(EVENTS_KEY)).toEqual(['일정'])
    expect(screen.getByRole('button', { name: MENU_NAME })).toBeTruthy()
})
