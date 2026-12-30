import { afterEach, beforeEach, describe, expect, mock, spyOn, test } from 'bun:test'
import { act, fireEvent, render, waitFor, within } from '@testing-library/react'
import type { ComponentProps } from 'react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import type { MailboxAccount, MailboxFolder } from '@entities/mailbox/mailbox.schema'
import { createMailboxAccount, createMailboxFolder } from '@tests/support/mail/create-mailbox-data'
import { createMailWrapper } from '@tests/support/mail/mail-wrapper'
import { moveSortableRow } from '@tests/support/move-sortable-row'
import { createDataResponse, createErrorResponse, stubHub } from '@tests/support/stub-hub'
import { Sidebar } from '@widgets/mail/sidebar/sidebar.client'

const STORAGE_KEY = 'mail-sidebar-collapsed'
const COMPACT_MEDIA_QUERY = '(max-width: 1023px)'

const WORK = createMailboxAccount({ id: 1, displayName: 'Work', email: 'work@example.com' })
const HOME = createMailboxAccount({ id: 2, displayName: 'Home', email: 'home@example.com' })
const SIDE = createMailboxAccount({ id: 3, displayName: 'Side', email: 'side@example.com' })

const WORK_INBOX = createMailboxFolder({ id: 11, accountId: 1, name: 'INBOX', type: 'inbox', unreadCount: 2 })
const WORK_SENT = createMailboxFolder({ id: 12, accountId: 1, name: 'Sent', type: 'sent', unreadCount: 0 })
const HOME_INBOX = createMailboxFolder({ id: 21, accountId: 2, name: 'INBOX', type: 'inbox', unreadCount: 0 })
const FOLDERS: MailboxFolder[] = [WORK_INBOX, WORK_SENT, HOME_INBOX]

let calls: ReturnType<typeof stubHub>
let accounts: MailboxAccount[]
let failingPath: string | undefined
let isPending: boolean
let isCompact: boolean

const readMedia = window.matchMedia.bind(window)
const createCompactMedia = () => Object.defineProperty(readMedia(COMPACT_MEDIA_QUERY), 'matches', { value: isCompact })

const respond = (path: string): Response | Promise<Response> => {
    if (isPending) return new Promise(() => undefined)
    if (failingPath && path.includes(failingPath)) return createErrorResponse(401, 'UNAUTHORIZED', 'failed')
    if (path.includes('/folders')) return createDataResponse(FOLDERS.filter(({ accountId }) => path.endsWith(`accountId=${accountId}`)))
    if (path.endsWith('/accounts')) return createDataResponse(accounts)
    return createDataResponse({ updated: true })
}

const countCalls = (path: string) => calls.filter((call) => call.path.includes(path)).length
const findCall = (path: string) => calls.find((call) => call.path.endsWith(path))

beforeEach(() => {
    window.localStorage.clear()
    accounts = [WORK, HOME, SIDE]
    failingPath = undefined
    isPending = false
    isCompact = false
    calls = stubHub(({ path }) => respond(path))
    spyOn(window, 'matchMedia').mockImplementation((query) => (query === COMPACT_MEDIA_QUERY ? createCompactMedia() : readMedia(query)))
})

afterEach(() => {
    mock.restore()
})

type SidebarProps = ComponentProps<typeof Sidebar>

const renderSidebar = async (overrides: Partial<SidebarProps> = {}) => {
    const props: SidebarProps = {
        selectedFolderId: 11,
        starredAccountId: undefined,
        onFolderSelect: mock(),
        onStarredSelect: mock(),
        onSync: mock(),
        onHistoricalSync: mock(),
        syncingAccountIds: new Set<number>(),
        ...overrides,
    }
    const view = render(
        <TooltipProvider>
            <Sidebar {...props} />
        </TooltipProvider>,
        { wrapper: createMailWrapper() },
    )
    const readAside = () => {
        const aside = view.container.querySelector<HTMLElement>('[data-slot="sidebar"]')
        if (!aside) throw new Error('사이드바가 없다')
        return aside
    }
    if (!isPending) await waitFor(() => expect(view.queryAllByRole('status', { name: 'Loading...' }).length).toBe(0))
    return { ...view, props, readAside }
}

const openContextMenu = (target: Element) => {
    fireEvent.pointerDown(target, { button: 2, ctrlKey: false })
    fireEvent.contextMenu(target)
}

describe('Sidebar', () => {
    describe('데스크톱', () => {
        test('패키지 Sidebar 안에 계정 트리를 그리고 머리에 계정 이름을 둔다', async () => {
            const { readAside, props } = await renderSidebar()
            const aside = readAside()

            expect(aside.getAttribute('data-collapsed')).toBe('false')
            expect(aside.querySelector('[data-slot="sidebar-header"]')?.textContent).toBe('Accounts')
            expect(within(aside).getByRole('region', { name: 'work@example.com' })).toBeDefined()

            fireEvent.click(within(aside).getByRole('button', { name: 'Sent' }))
            expect(props.onFolderSelect).toHaveBeenCalledWith(WORK_SENT)
        })

        test('접기 버튼과 Ctrl+B 로 접고 펼치며 접힘 상태를 localStorage 에 저장한다', async () => {
            const { readAside, getByRole } = await renderSidebar()

            fireEvent.click(getByRole('button', { name: '사이드바 접기' }))

            expect(readAside().getAttribute('data-collapsed')).toBe('true')
            expect(window.localStorage.getItem(STORAGE_KEY)).toBe('true')
            expect(within(readAside()).getByRole('group', { name: 'Accounts' })).toBeDefined()

            act(() => {
                fireEvent.keyDown(window, { key: 'b', ctrlKey: true })
            })

            expect(readAside().getAttribute('data-collapsed')).toBe('false')
            expect(window.localStorage.getItem(STORAGE_KEY)).toBe('false')
        })

        test('저장된 접힘 상태로 시작한다', async () => {
            window.localStorage.setItem(STORAGE_KEY, 'true')

            const { readAside } = await renderSidebar()

            expect(readAside().getAttribute('data-collapsed')).toBe('true')
        })

        test('isCollapsed · onToggle 을 넘기면 그 값을 따르고 접기 버튼이 onToggle 을 부른다', async () => {
            const onToggle = mock()
            const { readAside, getByRole } = await renderSidebar({ isCollapsed: true, onToggle })

            expect(readAside().getAttribute('data-collapsed')).toBe('true')
            fireEvent.click(getByRole('button', { name: '사이드바 펼치기' }))

            expect(onToggle).toHaveBeenCalledTimes(1)
            expect(window.localStorage.getItem(STORAGE_KEY)).toBeNull()
        })

        test('접힌 레일에서 계정을 누르면 onAccountSwitch 가 없을 때 그 계정의 받은편지함을 고른다', async () => {
            const { getByRole, props } = await renderSidebar({ isCollapsed: true })

            fireEvent.click(getByRole('button', { name: 'home@example.com, no unread messages' }))

            expect(props.onFolderSelect).toHaveBeenCalledWith(HOME_INBOX)
        })

        test('접힌 레일은 onAccountSwitch 가 있으면 그것을 부르고 받은편지함이 없는 계정은 별표 보기로 연다', async () => {
            const onAccountSwitch = mock()
            const first = await renderSidebar({ isCollapsed: true, onAccountSwitch })
            fireEvent.click(first.getByRole('button', { name: 'home@example.com, no unread messages' }))
            expect(onAccountSwitch).toHaveBeenCalledWith(2)
            first.unmount()

            const { getByRole, props } = await renderSidebar({ isCollapsed: true })
            fireEvent.click(getByRole('button', { name: 'side@example.com, no unread messages' }))
            expect(props.onStarredSelect).toHaveBeenCalledWith(3)
        })

        test('접힌 레일은 고른 폴더가 속한 계정을 현재 계정으로 보고 그 폴더를 보인다', async () => {
            const { getByRole } = await renderSidebar({ isCollapsed: true, selectedFolderId: 21 })

            expect(getByRole('button', { name: 'home@example.com, no unread messages' }).getAttribute('aria-current')).toBe('true')
            expect(getByRole('group', { name: 'home@example.com' })).toBeDefined()
        })
    })

    describe('계정 순서', () => {
        test('푸터의 순서 편집을 켜면 손잡이만 있는 계정 행이 되고 손잡이로 옮긴 순서를 저장한다', async () => {
            const { getByRole, queryByRole } = await renderSidebar()

            fireEvent.click(getByRole('button', { name: 'Reorder accounts' }))

            expect(getByRole('button', { name: 'Reorder accounts' }).getAttribute('aria-pressed')).toBe('true')
            expect(queryByRole('button', { name: 'Sync now' })).toBeNull()
            expect(queryByRole('button', { name: 'Sent' })).toBeNull()

            const rows = accounts.map(({ email }) => getByRole('region', { name: email }))
            await moveSortableRow(getByRole('button', { name: 'Reorder Work' }), rows, 'ArrowDown')

            await waitFor(() => expect(findCall('/accounts/order')?.body).toEqual({ accountIds: [2, 1, 3] }))
        })

        test('순서 편집을 끄면 이전의 계정 펼침 상태로 돌아간다', async () => {
            const { getByRole } = await renderSidebar()

            fireEvent.click(getByRole('button', { name: 'Work' }))
            expect(getByRole('button', { name: 'Work 2 unread' }).getAttribute('aria-expanded')).toBe('false')

            fireEvent.click(getByRole('button', { name: 'Reorder accounts' }))
            expect(getByRole('button', { name: 'Reorder Work' })).toBeDefined()
            fireEvent.click(getByRole('button', { name: 'Reorder accounts' }))

            expect(getByRole('button', { name: 'Work 2 unread' }).getAttribute('aria-expanded')).toBe('false')
            expect(getByRole('button', { name: 'Home' }).getAttribute('aria-expanded')).toBe('true')
        })

        test('편집 모드 밖에서도 계정 메뉴의 아래로 이동이 같은 저장 경로를 쓴다', async () => {
            const { getByRole, findByRole } = await renderSidebar()

            openContextMenu(getByRole('button', { name: 'Work' }))
            fireEvent.click(await findByRole('menuitem', { name: 'Move down' }))

            await waitFor(() => expect(findCall('/accounts/order')?.body).toEqual({ accountIds: [2, 1, 3] }))
        })

        test('계정 메뉴의 모두 읽음은 계정 전체 읽음 처리를 부른다', async () => {
            const { getByRole, findByRole } = await renderSidebar()

            openContextMenu(getByRole('button', { name: 'Home' }))
            fireEvent.click(await findByRole('menuitem', { name: 'Mark All as Read' }))

            await waitFor(() => expect(findCall('/messages/mark-all-read')?.body).toEqual({ accountId: 2 }))
        })

        test('계정이 하나면 순서 편집 토글을 끄고 계정 메뉴에 이동 항목을 두지 않는다', async () => {
            accounts = [WORK]
            const { getByRole, findByRole, queryByRole } = await renderSidebar()

            expect(getByRole('button', { name: 'Reorder accounts' }).hasAttribute('disabled')).toBe(true)

            openContextMenu(getByRole('button', { name: 'Work' }))
            await findByRole('menuitem', { name: 'Sync' })
            expect(queryByRole('menuitem', { name: 'Move down' })).toBeNull()
        })
    })

    describe('상태', () => {
        test('계정 목록을 불러오지 못하면 경고와 다시 시도를 보이고 누르면 다시 불러온다', async () => {
            failingPath = '/accounts'
            const { getByRole, queryByRole } = await renderSidebar()
            const alert = getByRole('alert')

            expect(alert.textContent).toContain("Couldn't load accounts")
            expect(queryByRole('region')).toBeNull()

            fireEvent.click(within(alert).getByRole('button', { name: 'Retry' }))
            await waitFor(() => expect(countCalls('/accounts')).toBe(2))
        })

        test('폴더를 불러오지 못하면 트리 위에 경고를 두고 다시 시도는 폴더만 다시 불러온다', async () => {
            failingPath = '/folders'
            const { getByRole } = await renderSidebar()
            const alert = getByRole('alert')

            expect(alert.textContent).toContain("Couldn't load folders")
            expect(getByRole('region', { name: 'work@example.com' })).toBeDefined()

            fireEvent.click(within(alert).getByRole('button', { name: 'Retry' }))
            await waitFor(() => expect(countCalls('/folders')).toBe(accounts.length * 2))
            expect(countCalls('/accounts')).toBe(1)
        })

        test('불러오는 동안 스켈레톤을 보이고 순서 편집 모드에 들어가지 않는다', async () => {
            isPending = true
            const { getByRole, queryByRole } = await renderSidebar()

            expect(getByRole('status', { name: 'Loading...' })).toBeDefined()
            fireEvent.click(getByRole('button', { name: 'Reorder accounts' }))
            expect(queryByRole('button', { name: /^Reorder Work/ })).toBeNull()
        })

        test('계정이 없으면 빈 상태의 계정 추가 링크를 보인다', async () => {
            accounts = []
            const { getByText, getAllByRole } = await renderSidebar()

            expect(getByText('No accounts yet')).toBeDefined()
            expect(getAllByRole('link', { name: 'Add account' }).every((link) => link.getAttribute('href') === '/en/mail/settings')).toBe(true)
        })
    })

    describe('좁은 화면', () => {
        test('Sheet 를 열면 계정 트리를 보이고 폴더를 고르면 닫는다', async () => {
            isCompact = true
            const onMobileOpenChange = mock()
            const { getByRole, readAside, props } = await renderSidebar({ isMobileOpen: true, onMobileOpenChange })
            const sheet = getByRole('dialog', { name: 'Accounts' })

            expect(within(readAside()).queryByRole('region')).toBeNull()

            fireEvent.click(within(sheet).getByRole('button', { name: 'Sent' }))

            expect(props.onFolderSelect).toHaveBeenCalledWith(WORK_SENT)
            expect(onMobileOpenChange).toHaveBeenCalledWith(false)
        })

        test('별표 항목을 골라도 Sheet 를 닫고 닫기 버튼도 닫힘을 알린다', async () => {
            isCompact = true
            const onMobileOpenChange = mock()
            const { getByRole, props } = await renderSidebar({ isMobileOpen: true, onMobileOpenChange })
            const sheet = getByRole('dialog', { name: 'Accounts' })

            fireEvent.click(within(within(sheet).getByRole('region', { name: 'home@example.com' })).getByRole('button', { name: 'Starred' }))
            expect(props.onStarredSelect).toHaveBeenCalledWith(2)
            expect(onMobileOpenChange).toHaveBeenLastCalledWith(false)

            onMobileOpenChange.mockReset()
            fireEvent.click(within(sheet).getByRole('button', { name: 'Close' }))
            expect(onMobileOpenChange).toHaveBeenCalledWith(false)
        })

        test('열림 값을 넘기지 않아도 Ctrl+B 로 Sheet 를 스스로 연다', async () => {
            isCompact = true
            const { queryByRole, getByRole } = await renderSidebar()

            expect(queryByRole('dialog')).toBeNull()
            act(() => {
                fireEvent.keyDown(window, { key: 'b', metaKey: true })
            })

            expect(getByRole('dialog', { name: 'Accounts' })).toBeDefined()
            expect(window.localStorage.getItem(STORAGE_KEY)).toBeNull()
        })

        test('데스크톱 폭에서는 열림 값이 참이어도 Sheet 를 그리지 않는다', async () => {
            const { queryByRole } = await renderSidebar({ isMobileOpen: true, onMobileOpenChange: mock() })

            expect(queryByRole('dialog')).toBeNull()
        })
    })
})
