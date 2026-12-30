import { afterAll, beforeEach, describe, expect, mock, spyOn, test } from 'bun:test'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { ComponentProps } from 'react'
import { DEFAULT_SITE_THEME } from '@shared/constants/site-theme'
import { RECENT_SEARCHES_STORAGE_KEY } from '@shared/mail/lib/clear-session-data'
import { SiteProviders } from '@shared/providers/site-providers.client'
import { createTestAuthClient } from '@tests/support/create-test-auth-client'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { createMailboxAccount } from '@tests/support/mail/create-mailbox-data'
import { createMailWrapper } from '@tests/support/mail/mail-wrapper'

const { showError } = setUpFakeToast()
const respondToSignOut = mock<() => Promise<Response>>()

mock.module('@entities/auth/auth-client', () => ({
    authClient: createTestAuthClient((path) => (path === '/api/auth/sign-out' ? respondToSignOut() : Promise.resolve(Response.json(null)))),
}))

const { UserMenu } = await import('@widgets/mail/user-menu/user-menu.client')

const replace = spyOn(window.location, 'replace').mockImplementation(() => undefined)

const openMenu = async (changes: Partial<ComponentProps<typeof UserMenu>> = {}) => {
    const props = {
        user: { name: 'Owner', email: 'owner@example.com', image: null },
        accounts: [
            createMailboxAccount({ id: 1, email: 'one@example.com', displayName: null }),
            createMailboxAccount({ id: 2, email: 'two@example.com', displayName: 'Second' }),
        ],
        selectedAccountId: 1,
        onSelectAccount: mock(),
        onAddAccount: mock(),
        onSyncAll: mock(),
        isSyncing: false,
        ...changes,
    }
    render(
        <SiteProviders theme={DEFAULT_SITE_THEME}>
            <UserMenu {...props} />
        </SiteProviders>,
        { wrapper: createMailWrapper() },
    )
    const trigger = screen.getByRole('button', { name: 'Account menu, Owner' })
    fireEvent.keyDown(trigger, { key: 'Enter' })
    await screen.findByRole('menu')
    return { props, trigger }
}

const findItem = (name: string | RegExp) => screen.findByRole('menuitem', { name })

beforeEach(() => {
    localStorage.clear()
    replace.mockClear()
    respondToSignOut.mockReset()
    respondToSignOut.mockImplementation(async () => Response.json({ success: true }))
})

afterAll(() => replace.mockRestore())

describe('머리', () => {
    test('버튼은 머리글자를 넣은 공통 계정 칸이다', async () => {
        const { trigger } = await openMenu()

        expect(trigger.getAttribute('data-slot')).toBe('account-menu')
        expect(trigger.textContent).toBe('O')
    })

    test('이름과 이메일, 마지막 동기화 상태를 보인다', async () => {
        await openMenu({ lastSyncLabel: 'Last synced 2026.12.25 09:30' })

        expect(screen.getByText('Owner')).toBeDefined()
        expect(screen.getByText('owner@example.com')).toBeDefined()
        expect(screen.getByText('Last synced 2026.12.25 09:30').className).toContain('xl:hidden')
    })
})

describe('동기화', () => {
    test('좁은 화면에만 있는 항목이 모든 계정을 동기화한다', async () => {
        const { props } = await openMenu()
        const item = await findItem('Sync All')

        expect(item.className).toContain('md:hidden')
        fireEvent.click(item)
        expect(props.onSyncAll).toHaveBeenCalledTimes(1)
    })

    test('동기화하는 동안에는 누를 수 없고 스피너를 보인다', async () => {
        await openMenu({ isSyncing: true })

        expect((await findItem(/Sync All/)).getAttribute('data-disabled')).not.toBeNull()
        expect(screen.getByRole('status', { name: 'Loading...' })).toBeDefined()
    })
})

describe('계정', () => {
    test('하위 메뉴에서 다른 계정을 고른다', async () => {
        const { props } = await openMenu()
        const item = await findItem('Switch account')
        expect(item.className).toContain('lg:hidden')
        fireEvent.click(item)

        fireEvent.click(await screen.findByRole('menuitemradio', { name: 'Second' }))

        expect(props.onSelectAccount).toHaveBeenCalledTimes(1)
        expect(props.onSelectAccount).toHaveBeenCalledWith(2)
    })

    test('하위 메뉴에서 계정을 추가한다', async () => {
        const { props } = await openMenu()
        fireEvent.click(await findItem('Switch account'))

        fireEvent.click(await findItem('Add account'))

        expect(props.onAddAccount).toHaveBeenCalledTimes(1)
    })

    test('계정이 없으면 하위 메뉴가 없고 동기화할 수 없다', async () => {
        await openMenu({ accounts: [], selectedAccountId: undefined })

        expect(screen.queryByRole('menuitem', { name: 'Switch account' })).toBeNull()
        expect((await findItem('Sync All')).getAttribute('data-disabled')).not.toBeNull()
    })
})

test('테마 하위 메뉴는 지금 테마를 표시하고 고른 테마로 바꾼다', async () => {
    localStorage.setItem(DEFAULT_SITE_THEME.storageKey, 'dark')
    await openMenu()
    const item = await findItem('Theme')
    expect(item.className).toContain('md:hidden')
    fireEvent.click(item)

    expect((await screen.findByRole('menuitemradio', { name: 'Dark mode' })).getAttribute('aria-checked')).toBe('true')
    fireEvent.click(screen.getByRole('menuitemradio', { name: 'Light mode' }))

    expect(localStorage.getItem(DEFAULT_SITE_THEME.storageKey)).toBe('light')
})

test('설정 항목은 언어가 붙은 설정 화면의 링크다', async () => {
    await openMenu()

    expect((await findItem('Settings')).getAttribute('href')).toBe('/en/mail/settings')
})

describe('로그아웃', () => {
    beforeEach(() => localStorage.setItem(RECENT_SEARCHES_STORAGE_KEY, JSON.stringify(['invoice'])))

    test('끝나면 이 기기의 기록을 지우고 로그인 화면을 새로 연다', async () => {
        await openMenu()

        fireEvent.click(await findItem('Logout'))

        await waitFor(() => expect(replace.mock.calls).toEqual([['/en/login']]))
        expect(localStorage.getItem(RECENT_SEARCHES_STORAGE_KEY)).toBeNull()
        expect(showError).not.toHaveBeenCalled()
    })

    test('끝날 때까지 칸이 바쁘다고 알린다', async () => {
        respondToSignOut.mockImplementation(() => new Promise(() => undefined))
        const { trigger } = await openMenu()

        fireEvent.click(await findItem('Logout'))

        await waitFor(() => expect(trigger.getAttribute('aria-busy')).toBe('true'))
    })

    test.each<[string, () => Promise<Response>]>([
        ['서버가 거절하면', async () => Response.json({ message: 'down' }, { status: 500 })],
        ['연결이 끊기면', () => Promise.reject(new TypeError('Failed to fetch'))],
    ])('%s 알리고 화면과 기록을 그대로 둔다', async (_name, respond) => {
        respondToSignOut.mockImplementation(respond)
        await openMenu()

        fireEvent.click(await findItem('Logout'))

        await waitFor(() => expect(showError.mock.calls).toEqual([['Logout failed. Please try again.']]))
        expect(replace).not.toHaveBeenCalled()
        expect(localStorage.getItem(RECENT_SEARCHES_STORAGE_KEY)).not.toBeNull()
    })
})
