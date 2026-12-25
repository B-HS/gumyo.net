import { afterEach, beforeEach, describe, expect, it, mock } from 'bun:test'
import { act, render, screen, waitFor } from '@testing-library/react'
import * as navigation from 'next/navigation'
import { isValidElement } from 'react'
import type { MailboxAccount, MailboxFolder } from '@entities/mailbox/mailbox.schema'
import { QUERY_KEY } from '@shared/query/query-key'
import { createMailboxAccount, createMailboxFolder, createMailboxMessage } from '@tests/support/mail/create-mailbox-data'
import { createMailQueryClient, createMailWrapper } from '@tests/support/mail/mail-wrapper'
import { createDataResponse, stubHub } from '@tests/support/stub-hub'
import type { AiPanelProps } from '@widgets/mail/ai-panel/ai-panel.client'
import type { ComposeDialogProps } from '@widgets/mail/compose-dialog/compose-dialog.client'
import type { DetailPaneProps } from '@widgets/mail/mail-screen/detail-pane.client'
import type { MessageListProps } from '@widgets/mail/message-list/message-list.client'
import type { SearchPanelProps } from '@widgets/mail/search-panel/search-panel.client'
import type { SidebarProps } from '@widgets/mail/sidebar/sidebar.client'
import type { SiteHeaderProps } from '@widgets/mail/site-header/site-header.client'

type SheetProps = Pick<AiPanelProps, 'open' | 'accountId'> & { onOpenChange: (open: boolean) => void }

const SIDEBAR_COLLAPSED_KEY = 'mail-sidebar-collapsed'
const DESKTOP_WIDTH = 1440
const COMPACT_WIDTH = 800
const REPLY = { mode: 'reply', messageId: 5 } as const

const createProbe = <Props,>() => {
    let latest: Props | null = null
    return {
        Component: (props: Props) => {
            latest = props
            return null
        },
        isShown: () => latest !== null,
        read: () => {
            if (latest === null) throw new Error('The component is not on the screen')
            return latest
        },
        reset: () => {
            latest = null
        },
    }
}

const header = createProbe<SiteHeaderProps>()
const sidebar = createProbe<SidebarProps>()
const list = createProbe<MessageListProps>()
const search = createProbe<SearchPanelProps>()
const detail = createProbe<DetailPaneProps>()
const compose = createProbe<ComposeDialogProps>()
const aiPanel = createProbe<AiPanelProps>()
const aiSheet = createProbe<SheetProps>()
const probes = [header, sidebar, list, search, detail, compose, aiPanel, aiSheet]

const push = mock()
const replace = mock()
const startAccount = mock(async () => undefined)
let address = ''
let accounts: MailboxAccount[] = []
let folders: MailboxFolder[] = []
let answerFolders = (accountId: number): Response | Promise<Response> =>
    createDataResponse(folders.filter((folder) => folder.accountId === accountId))

const siteHeader = await import('@widgets/mail/site-header/site-header.client')

mock.module('next/navigation', () => ({ ...navigation, useSearchParams: () => new URLSearchParams(address) }))
mock.module('@shared/mail/i18n/navigation', () => ({ useRouter: () => ({ push, replace }) }))
mock.module('@entities/auth/session.query', () => ({
    useViewer: () => ({ status: 'user', user: { name: 'Tester', email: 'tester@example.com', image: null } }),
}))
mock.module('@widgets/mail/sync-control/use-sync-control', () => ({
    useSyncControl: () => ({
        syncingAccountIds: new Set(),
        syncAccount: mock(),
        syncAll: mock(),
        isSyncNeeded: false,
        historicalSync: { state: 'idle', progress: { synced: 0, totalEstimate: 0 }, error: null, start: mock(), startAccount },
    }),
}))
mock.module('@widgets/mail/site-header/site-header.client', () => ({ ...siteHeader, SiteHeader: header.Component }))
mock.module('@widgets/mail/sidebar/sidebar.client', () => ({ Sidebar: sidebar.Component }))
mock.module('@widgets/mail/message-list/message-list.client', () => ({ MessageList: list.Component }))
mock.module('@widgets/mail/search-panel/search-panel.client', () => ({ SearchPanel: search.Component }))
mock.module('@widgets/mail/mail-screen/detail-pane.client', () => ({ DetailPane: detail.Component }))
mock.module('@widgets/mail/compose-dialog/compose-dialog.client', () => ({ ComposeDialog: compose.Component }))
mock.module('@widgets/mail/ai-panel/ai-panel.client', () => ({ AiPanel: aiPanel.Component }))
mock.module('@widgets/mail/ai-panel/ai-sheet.client', () => ({ AiSheet: aiSheet.Component }))

const { MailScreen } = await import('@widgets/mail/mail-screen/mail-screen.client')

const setWidth = (width: number) => {
    Object.assign(window, { innerWidth: width })
    window.dispatchEvent(new Event('resize'))
}

const renderScreen = async (search = '', { isReady = () => header.read().accounts.length === accounts.length } = {}) => {
    address = search
    const queryClient = createMailQueryClient()
    const { rerender } = render(<MailScreen />, { wrapper: createMailWrapper(queryClient) })
    await waitFor(() => expect(isReady()).toBe(true))
    await act(async () => undefined)

    const goTo = (nextSearch: string) => {
        address = nextSearch
        rerender(<MailScreen />)
    }
    const changeAccounts = (nextAccounts: MailboxAccount[]) => act(async () => queryClient.setQueryData(QUERY_KEY.MAILBOX.ACCOUNTS, nextAccounts))
    return { goTo, changeAccounts }
}

const waitForFolder = (folderId: number) => waitFor(() => expect(list.read().params.folderId).toBe(folderId))

beforeEach(() => {
    probes.forEach(({ reset }) => reset())
    accounts = [createMailboxAccount({ id: 1 })]
    folders = [
        createMailboxFolder({ id: 99, accountId: 1, type: 'inbox', unreadCount: 3 }),
        createMailboxFolder({ id: 7, accountId: 1, type: 'sent', unreadCount: 0 }),
    ]
    answerFolders = (accountId) => createDataResponse(folders.filter((folder) => folder.accountId === accountId))
    push.mockReset()
    replace.mockReset()
    startAccount.mockClear()
    window.localStorage.clear()
    setWidth(DESKTOP_WIDTH)
    stubHub(({ path }) => {
        if (path.startsWith('/api/mail/accounts')) return createDataResponse(accounts)
        if (path.startsWith('/api/mail/folders')) return answerFolders(Number(new URLSearchParams(path.split('?')[1]).get('accountId')))
        throw new Error(`Unexpected request: ${path}`)
    })
})

afterEach(() => {
    mock.restore()
})

describe('주소와 목록', () => {
    it('중요 메일과 폴더의 주소를 목록의 조회 값으로 바꾼다', async () => {
        const { goTo } = await renderScreen('accountId=1&starred=true')
        expect(list.read().params).toEqual({ accountId: 1, isStarred: true, limit: 20 })
        expect(sidebar.read()).toMatchObject({ starredAccountId: 1, selectedFolderId: undefined })

        goTo('accountId=1&folderId=7')
        expect(list.read().params).toEqual({ accountId: 1, folderId: 7, limit: 20 })
        expect(isValidElement(list.read().banner)).toBe(true)
    })

    it('없는 계정과 폴더, 숫자가 아닌 값은 첫 계정의 받은편지함으로 대신한다', async () => {
        const { goTo } = await renderScreen('accountId=5&folderId=12345')
        await waitForFolder(99)
        expect(header.read().selectedAccountId).toBe(1)

        goTo('accountId=abc&folderId=x&messageId=y')
        expect(list.read().params).toEqual({ accountId: 1, folderId: 99, limit: 20 })
        expect(detail.read().messageId).toBeUndefined()
    })

    it('주소에 계정이 없으면 계정의 순서가 바뀌어도 처음 계정을 유지하고, 그 계정이 없어지면 첫 계정으로 바꾼다', async () => {
        const [first, second] = [createMailboxAccount({ id: 1 }), createMailboxAccount({ id: 2 })]
        accounts = [first, second]
        const { changeAccounts } = await renderScreen()

        await changeAccounts([second, first])
        await waitFor(() => expect(header.read().accounts[0]?.id).toBe(2))
        expect(header.read().selectedAccountId).toBe(1)

        await changeAccounts([second])
        await waitFor(() => expect(header.read().selectedAccountId).toBe(2))
    })

    it('폴더를 받는 동안에는 계정 전체의 목록을 조회하지 않는다', async () => {
        answerFolders = () => new Promise(() => undefined)
        await renderScreen('accountId=1')

        expect(list.read()).toMatchObject({ params: { accountId: undefined, folderId: undefined }, isPreparing: true })
    })

    it('폴더나 중요 메일을 고르면 검색어와 메일을 지우고, 계정을 바꾸면 그 계정의 받은편지함으로 간다', async () => {
        accounts = [createMailboxAccount({ id: 1 }), createMailboxAccount({ id: 2 })]
        folders = [...folders, createMailboxFolder({ id: 20, accountId: 2, type: 'inbox', unreadCount: 2 })]
        await renderScreen('accountId=1&q=invoice&messageId=5')
        await waitFor(() => expect(document.title).toBe('(5) Mail'))

        act(() => sidebar.read().onFolderSelect(createMailboxFolder({ id: 7, accountId: 1, type: 'sent' })))
        expect(push).toHaveBeenLastCalledWith('/mail?accountId=1&folderId=7')

        act(() => sidebar.read().onStarredSelect(1))
        expect(push).toHaveBeenLastCalledWith('/mail?accountId=1&starred=true')

        act(() => sidebar.read().onAccountSwitch?.(2))
        expect(push).toHaveBeenLastCalledWith('/mail?accountId=2&q=invoice&folderId=20')
    })

    it('고르지 않은 계정의 지난 메일도 그 계정으로 받는다', async () => {
        await renderScreen()

        sidebar.read().onHistoricalSync(2)

        expect(startAccount).toHaveBeenCalledWith(2)
    })
})

describe('검색', () => {
    it('검색 중에 이어서 입력하면 기록을 쌓지 않고, 처음 검색하면 쌓는다', async () => {
        const { goTo } = await renderScreen('accountId=1')

        header.read().onSearch('hel', { replace: true })
        expect(push).toHaveBeenCalledWith('/mail?accountId=1&q=hel')
        expect(replace).not.toHaveBeenCalled()

        goTo('accountId=1&q=hel')
        header.read().onSearch('hello', { replace: true })
        expect(replace).toHaveBeenCalledWith('/mail?accountId=1&q=hello')

        header.read().onSearch('')
        expect(push).toHaveBeenLastCalledWith('/mail?accountId=1')
    })

    it('검색 결과에서 거르는 값을 바꾸면 주소의 q 가 바뀐다', async () => {
        await renderScreen('accountId=1&q=invoice')
        expect(search.read().query).toBe('invoice')

        search.read().onQueryChange?.('invoice has:attachment')

        expect(push).toHaveBeenCalledWith('/mail?accountId=1&q=invoice+has%3Aattachment')
    })
})

describe('사이드바', () => {
    it('접힘을 저장하고 머리말과 사이드바에 같은 값을 넘긴다', async () => {
        window.localStorage.setItem(SIDEBAR_COLLAPSED_KEY, 'true')
        await renderScreen()
        expect([sidebar.read().isCollapsed, header.read().isSidebarCollapsed]).toEqual([true, true])

        act(() => sidebar.read().onToggle?.())

        expect([sidebar.read().isCollapsed, header.read().isSidebarCollapsed]).toEqual([false, false])
        expect(window.localStorage.getItem(SIDEBAR_COLLAPSED_KEY)).toBe('false')
    })

    it('좁은 화면에서만 사이드바를 시트로 열고 폴더를 고르면 닫는다', async () => {
        await renderScreen()
        act(() => header.read().onOpenMobileSidebar?.())
        expect(sidebar.read().isMobileOpen).toBe(false)

        act(() => sidebar.read().onMobileOpenChange?.(false))
        act(() => setWidth(COMPACT_WIDTH))
        act(() => header.read().onOpenMobileSidebar?.())
        expect(sidebar.read().isMobileOpen).toBe(true)

        act(() => sidebar.read().onFolderSelect(createMailboxFolder({ id: 7, accountId: 1, type: 'sent' })))
        expect(sidebar.read().isMobileOpen).toBe(false)
    })
})

describe('상세와 답장', () => {
    it('나눈 화면은 목록과 상세를 함께 그리고 화면의 제목을 가진다', async () => {
        await renderScreen('accountId=1&folderId=99&messageId=5')

        expect(screen.getByRole('heading', { level: 1, name: 'Mail' })).toBeDefined()
        expect(list.isShown()).toBe(true)
        expect(detail.read()).toMatchObject({ messageId: 5, isSinglePane: false, onBack: undefined, replyState: null })
    })

    it('계정이 없으면 새 메일을 쓸 수 없다', async () => {
        accounts = []
        await renderScreen('', { isReady: () => list.read().isPreparing === false })

        expect(detail.read().onCompose).toBeUndefined()
        expect(compose.isShown()).toBe(false)
    })

    it('좁은 화면은 한 칸에 상세를 그리고 뒤로 가면 목록으로 돌아간다', async () => {
        setWidth(COMPACT_WIDTH)
        await renderScreen('accountId=1&folderId=99&messageId=5')
        expect(detail.read().isSinglePane).toBe(true)
        expect(list.isShown()).toBe(false)

        act(() => detail.read().onBack?.())
        expect(push).toHaveBeenLastCalledWith('/mail?accountId=1&folderId=99')
    })

    it('목록만 보기를 고르면 넓은 화면도 한 칸이 되고 고른 값을 저장한다', async () => {
        await renderScreen('accountId=1&folderId=99&messageId=5')
        expect(detail.read().isSinglePane).toBe(false)

        act(() => header.read().onViewModeChange('list'))
        expect(detail.read().isSinglePane).toBe(true)
        expect(window.localStorage.getItem('mail-view-mode')).toBe('list')
    })

    it('목록의 답장은 그 메일을 열고 답장을 연다', async () => {
        const { goTo } = await renderScreen('accountId=1&folderId=99')

        act(() => list.read().onReply?.(createMailboxMessage({ id: 8 })))
        expect(push).toHaveBeenLastCalledWith('/mail?accountId=1&folderId=99&messageId=8')

        goTo('accountId=1&folderId=99&messageId=8')
        expect(detail.read().replyState).toEqual({ mode: 'reply', messageId: 8 })
    })

    it('열어 둔 메일을 상세나 목록에서 지우면 답장을 닫고 주소에서 메일을 뺀다', async () => {
        await renderScreen('accountId=1&folderId=99&messageId=5')
        act(() => detail.read().onReplyStateChange(REPLY))
        expect(detail.read().replyState).toEqual(REPLY)

        act(() => detail.read().onDeleted?.(5))
        expect(detail.read().replyState).toBeNull()
        expect(push).toHaveBeenLastCalledWith('/mail?accountId=1&folderId=99')

        push.mockClear()
        act(() => list.read().onSelectedMessageDeleted?.())
        expect(push).toHaveBeenLastCalledWith('/mail?accountId=1&folderId=99')
    })

    it('브라우저의 뒤로 가기로 다른 메일이 열리면 앞 메일의 답장을 보이지 않는다', async () => {
        const { goTo } = await renderScreen('accountId=1&folderId=99&messageId=5')
        act(() => detail.read().onReplyStateChange(REPLY))

        goTo('accountId=1&folderId=99&messageId=4')

        expect(detail.read()).toMatchObject({ messageId: 4, replyState: null })
    })

    it('임시보관 메일은 새 메일 창에서 열고 닫으면 비운다', async () => {
        await renderScreen('accountId=1&folderId=99')

        act(() => list.read().onSelectMessage(createMailboxMessage({ id: 55, isDraft: true })))
        expect(compose.read()).toMatchObject({ open: true, draftMessageId: 55, defaultAccountId: 1 })
        expect(push).not.toHaveBeenCalled()

        act(() => compose.read().onOpenChange(false))
        expect(compose.read()).toMatchObject({ open: false, draftMessageId: undefined })
    })
})

describe('AI', () => {
    it('나눈 화면에서는 처음 열 때 칸에 그리고, 닫아도 대화를 남긴다', async () => {
        await renderScreen()
        expect([aiPanel.isShown(), aiSheet.isShown()]).toEqual([false, false])

        act(() => header.read().onToggleAiChat())
        expect(aiPanel.read()).toMatchObject({ open: true, accountId: 1 })

        act(() => aiPanel.read().onClose())
        expect(aiPanel.read().open).toBe(false)
        expect(aiSheet.isShown()).toBe(false)
    })

    it('한 칸 화면에서는 시트로 열고 닫는다', async () => {
        setWidth(COMPACT_WIDTH)
        await renderScreen()

        act(() => header.read().onToggleAiChat())
        expect(aiSheet.read()).toMatchObject({ open: true, accountId: 1 })

        act(() => aiSheet.read().onOpenChange(false))
        expect(aiSheet.read().open).toBe(false)
    })
})

describe('쓰던 답장', () => {
    it.each([
        { name: '넓은 화면', width: DESKTOP_WIDTH, left: 'accountId=1&folderId=99&messageId=6' },
        { name: '한 칸 화면의 목록', width: COMPACT_WIDTH, left: 'accountId=1&folderId=99' },
    ])('$name 에서 뒤로 가도 답장을 남겨 두고 돌아오면 다시 보인다', async ({ width, left }) => {
        setWidth(width)
        const opened = 'accountId=1&folderId=99&messageId=5'
        const { goTo } = await renderScreen(opened)
        act(() => detail.read().onReplyStateChange(REPLY))
        expect(detail.read()).toMatchObject({ replyState: REPLY, heldReply: null })

        act(() => goTo(left))
        expect(detail.read()).toMatchObject({ replyState: null, heldReply: REPLY })
        act(() => goTo(opened))
        expect(detail.read()).toMatchObject({ replyState: REPLY, heldReply: null })
    })
})
