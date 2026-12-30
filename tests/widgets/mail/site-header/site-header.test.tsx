import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { ComponentProps } from 'react'
import { SiteHeader } from '@widgets/mail/site-header/site-header.client'
import type { AiConnectionStatus, AiProvider } from '@entities/ai/ai.type'
import { DEFAULT_SITE_THEME } from '@shared/constants/site-theme'
import { SiteProviders } from '@shared/providers/site-providers.client'
import { createMailboxAccount } from '@tests/support/mail/create-mailbox-data'
import { createMailWrapper } from '@tests/support/mail/mail-wrapper'
import { createDataResponse, stubHub } from '@tests/support/stub-hub'

type HeaderChanges = Partial<Omit<ComponentProps<typeof SiteHeader>, 'onSelectAccount' | 'onViewModeChange'>>

const createProps = (changes: HeaderChanges = {}) => ({
    user: { name: 'Owner', email: 'owner@example.com', image: null },
    accounts: [
        createMailboxAccount({ id: 1, email: 'one@example.com', displayName: null }),
        createMailboxAccount({ id: 2, email: 'two@example.com', displayName: null }),
    ],
    selectedAccountId: 1,
    lastSyncAt: null,
    viewMode: 'right' as const,
    onViewModeChange: mock(),
    onSelectAccount: mock(),
    onAddAccount: mock(),
    onCompose: mock(),
    onSearch: mock(),
    onSyncAll: mock(),
    onToggleAiChat: mock(),
    isAiChatOpen: false,
    isSyncing: false,
    ...changes,
})

const createProvider = (status: AiConnectionStatus): AiProvider => ({
    id: 1,
    provider: 'ollama',
    authType: 'none',
    status,
    statusDetail: null,
    displayName: 'Ollama',
    lastUsedAt: null,
    lastRefreshedAt: null,
    modelsFetchedAt: null,
    createdAt: '2026-01-15T10:00:00Z',
    updatedAt: null,
})

const renderHeader = (changes: HeaderChanges = {}) => {
    const props = createProps(changes)
    const view = render(
        <SiteProviders theme={DEFAULT_SITE_THEME} hasTooltip>
            <SiteHeader {...props} />
        </SiteProviders>,
        { wrapper: createMailWrapper() },
    )
    return { ...view, props }
}

const openMenu = async (name: string) => {
    fireEvent.keyDown(screen.getByRole('button', { name }), { key: 'Enter' })
    await screen.findByRole('menu')
}

let providers: AiProvider[] = []
let calls: ReturnType<typeof stubHub> = []

beforeEach(() => {
    localStorage.clear()
    providers = []
    calls = stubHub(() => createDataResponse(providers))
})

afterEach(() => mock.restore())

test('위에 붙는 머리말의 아래 선은 안쪽 막대가 갖는다', () => {
    const { container } = renderHeader()
    const header = container.querySelector('header')

    expect(header?.getAttribute('data-sticky-chrome')).toBe('header')
    expect(header?.className).toContain('bg-sidebar')
    expect(header?.className).not.toContain('border-b')
    expect(header?.firstElementChild?.className).toContain('h-header-mobile')
    expect(header?.firstElementChild?.className).toContain('md:h-header')
    expect(header?.firstElementChild?.className).toContain('border-b')
})

describe('계정 고르기', () => {
    test('다른 계정을 고른다', async () => {
        const { props } = renderHeader()
        await openMenu('Switch account: one@example.com')

        fireEvent.click(screen.getByRole('menuitemradio', { name: 'two@example.com' }))

        expect(props.onSelectAccount.mock.calls).toEqual([[2]])
    })

    test('계정을 추가한다', async () => {
        const { props } = renderHeader()
        await openMenu('Switch account: one@example.com')

        fireEvent.click(screen.getByRole('menuitem', { name: 'Add account' }))

        expect(props.onAddAccount).toHaveBeenCalledTimes(1)
    })

    test('칸의 폭이 사이드바를 따라간다', () => {
        const { unmount } = renderHeader()
        expect(screen.getByRole('button', { name: 'Switch account: one@example.com' }).parentElement?.className).toContain('w-64')
        unmount()

        renderHeader({ isSidebarCollapsed: true })
        const trigger = screen.getByRole('button', { name: 'Switch account' })

        expect(trigger.parentElement?.className).toContain('w-12')
        expect(trigger.getAttribute('title')).toBe('one@example.com')
        expect(screen.queryByText('one@example.com')).toBeNull()
    })

    test('계정이 없어도 칸을 비워 두고 새 메일과 동기화는 누를 수 없다', () => {
        const { container } = renderHeader({ accounts: [], selectedAccountId: undefined })

        expect(screen.queryByRole('button', { name: /^Switch account/ })).toBeNull()
        expect(container.querySelector('header [aria-hidden="true"].w-64')).not.toBeNull()
        expect(screen.getByRole('button', { name: 'New Mail' }).hasAttribute('disabled')).toBe(true)
        expect(screen.getByRole('button', { name: 'Sync all accounts' }).hasAttribute('disabled')).toBe(true)
    })
})

test('레이아웃 메뉴에서 보기 방식을 바꾼다', async () => {
    const { props } = renderHeader()
    await openMenu('Layout')

    fireEvent.click(screen.getByRole('menuitemradio', { name: 'Split bottom' }))

    expect(props.onViewModeChange.mock.calls).toEqual([['bottom']])
})

test('사이드바 열기 칸은 여는 함수가 있을 때만 있다', () => {
    const { unmount } = renderHeader()
    expect(screen.queryByRole('button', { name: 'Open sidebar' })).toBeNull()
    unmount()

    const onOpenMobileSidebar = mock()
    renderHeader({ onOpenMobileSidebar })
    fireEvent.click(screen.getByRole('button', { name: 'Open sidebar' }))

    expect(onOpenMobileSidebar).toHaveBeenCalledTimes(1)
})

test('새 메일 칸이 쓰기를 연다', () => {
    const { props } = renderHeader()

    fireEvent.click(screen.getByRole('button', { name: 'New Mail' }))

    expect(props.onCompose).toHaveBeenCalledTimes(1)
})

describe('동기화', () => {
    test('모든 계정을 동기화하고 하는 동안에는 누를 수 없다', () => {
        const { props, unmount } = renderHeader()
        fireEvent.click(screen.getByRole('button', { name: 'Sync all accounts' }))
        expect(props.onSyncAll).toHaveBeenCalledTimes(1)
        unmount()

        const { props: syncingProps } = renderHeader({ isSyncing: true })
        const cell = screen.getByRole('button', { name: 'Sync all accounts' })
        fireEvent.click(cell)

        expect(cell.getAttribute('aria-busy')).toBe('true')
        expect(syncingProps.onSyncAll).not.toHaveBeenCalled()
    })

    test.each([
        ['error', 'Sync failed'],
        ['running', 'Syncing...'],
        ['success', /^Last synced/],
    ] as const)('마지막 상태가 %s 이면 그에 맞는 글을 보인다', (lastSyncStatus, label) => {
        renderHeader({ lastSyncAt: new Date().toISOString(), lastSyncStatus })

        expect(screen.getByText(label)).toBeDefined()
        expect(screen.queryAllByText(/^Last synced/)).toHaveLength(lastSyncStatus === 'success' ? 1 : 0)
    })
})

describe('AI 칸', () => {
    test('쓸 수 있는 연결이 없으면 없다', async () => {
        providers = [createProvider('disabled'), createProvider('reauth_required')]
        renderHeader()

        await waitFor(() => expect(calls.map(({ path }) => path)).toEqual(['/api/ai/providers']))
        await Bun.sleep(20)
        expect(screen.queryByRole('button', { name: 'AI assistant' })).toBeNull()
    })

    test('연결이 있으면 열린 상태를 보이고 누르면 여닫는다', async () => {
        providers = [createProvider('active')]
        const { props } = renderHeader({ isAiChatOpen: true })
        const toggle = await screen.findByRole('button', { name: 'AI assistant' })

        expect(toggle.getAttribute('aria-pressed')).toBe('true')
        expect(toggle.classList.contains('bg-foreground')).toBe(true)
        fireEvent.click(toggle)

        expect(props.onToggleAiChat).toHaveBeenCalledTimes(1)
    })
})
