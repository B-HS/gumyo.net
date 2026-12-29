import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import type { JSONContent } from '@tiptap/core'
import * as sonner from 'sonner'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { SetLocaleContext } from '@shared/i18n/use-set-locale'
import memoKo from '@shared/memo/messages/ko.json'
import { createMemoFolder, createMemoPage } from '@tests/support/create-memo-page'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { type FakeVersion, setUpFakeMemoHub } from '@tests/support/fake-memo-hub'
import { mockMemoNavigation } from '@tests/support/memo-navigation'
import { mockNextIntl } from '@tests/support/next-intl'

type ToastOptions = { action: { label: string; onClick: () => void } }

const USER = { id: 'user-1', name: '김하늘', email: 'sky@example.com', role: 'admin' }
const WIDE_SCREEN_PX = 1440
const LONG_AGO = '2026-01-02T00:00:00.000Z'

const showToast = Object.assign(mock<(message: string, options?: ToastOptions) => void>(), {
    success: mock<(message: string, options?: ToastOptions) => void>(),
    error: mock<(message: string) => void>(),
})

mock.module('sonner', () => ({ ...sonner, toast: showToast }))
mock.module('@entities/auth/auth-client', () => ({
    authClient: { signOut: mock(), getSession: async () => ({ data: { user: USER, permissions: {} }, error: null }) },
}))
mockMemoNavigation()
mockNextIntl(memoKo)

const { MemoApp } = await import('@widgets/memo/memo-app/memo-app.client')

const paragraph = (text: string): JSONContent => ({ type: 'paragraph', content: [{ type: 'text', text }] })
const createVersion = (version: Partial<FakeVersion> & Pick<FakeVersion, 'id' | 'content' | 'createdAt'>): FakeVersion => ({
    reason: 'auto',
    name: null,
    title: '계획',
    revision: 1,
    userName: '김하늘',
    ...version,
})

const PAGES = [
    createMemoFolder({ id: 'notes', systemName: 'notes', title: '메모', position: 'a0' }),
    createMemoFolder({ id: 'work', title: '업무', position: 'a1' }),
    createMemoPage({ id: 'plan', title: '계획', parentId: 'notes' }),
    createMemoPage({ id: 'report', title: '보고', parentId: 'work' }),
]
const HISTORY = {
    plan: [
        createVersion({
            id: 'second',
            createdAt: '2026-12-28T07:41:00.000Z',
            content: [paragraph('그대로인 줄'), paragraph('새로 쓴 줄'), paragraph('또 쓴 줄')],
        }),
        createVersion({
            id: 'first',
            name: '회의 전',
            reason: 'manual',
            title: '처음 계획',
            createdAt: '2026-12-28T05:05:00.000Z',
            content: [paragraph('그대로인 줄'), paragraph('지운 줄')],
        }),
        {
            type: 'activity' as const,
            kind: 'created',
            source: 'app',
            tokenName: null,
            userName: '김하늘',
            details: null,
            startedAt: '2026-12-28T05:00:00.000Z',
            endedAt: '2026-12-28T05:00:00.000Z',
        },
    ],
}

/** Also behind a dialog, where the columns are hidden from the accessibility tree. */
const historyPane = () => screen.getByRole('region', { name: '편집 이력', hidden: true })
const versionPane = () => screen.getByRole('region', { name: '앞 시점의 본문' })
const list = () => screen.getByRole('region', { name: '메모 목록', hidden: true })
const nav = () => screen.getAllByRole('navigation', { name: '메모 메뉴' })[0]
const press = (element: HTMLElement) => act(async () => fireEvent.click(element))
const openMenu = async (element: HTMLElement) => {
    await act(async () => fireEvent.contextMenu(element))
    return screen.findByRole('menu')
}
const openButtonMenu = async (element: HTMLElement) => {
    element.focus()
    await act(async () => fireEvent.keyDown(element, { key: 'Enter' }))
    return screen.findByRole('menu')
}
const choose = async (menu: HTMLElement, name: string) => press(within(menu).getByRole('menuitem', { name }))
const confirm = async (name: string) => press(within(await screen.findByRole('alertdialog')).getByRole('button', { name }))

const start = async (path: string, { pages = PAGES, isWithHistory = true }: { pages?: readonly MemoPage[]; isWithHistory?: boolean } = {}) => {
    window.history.replaceState(null, '', path)
    const hub = setUpFakeMemoHub({
        pages,
        bodies: { plan: [paragraph('그대로인 줄'), paragraph('지금 쓴 줄')] },
        history: isWithHistory ? HISTORY : {},
    })
    const Wrapper = createQueryWrapper(new QueryClient({ defaultOptions: { queries: { retry: false } } }))
    render(
        <Wrapper>
            <SetLocaleContext value={() => undefined}>
                <TooltipProvider>
                    <MemoApp user={USER} renderedAddress={path} defaultCollapsed={false} />
                </TooltipProvider>
            </SetLocaleContext>
        </Wrapper>,
    )
    await waitFor(() => expect(hub.calls.some(({ path: called }) => called.startsWith('/api/memo/changes'))).toBe(true))
    return hub
}

beforeEach(() => {
    window.innerWidth = WIDE_SCREEN_PX
    window.localStorage.clear()
    showToast.mockClear()
    showToast.success.mockClear()
    showToast.error.mockClear()
})

afterEach(() => {
    cleanup()
    mock.restore()
})

describe('편집 이력', () => {
    test('목록 자리에 한 일과 시점이 새것부터 나오고, 닫으면 목록으로 돌아간다', async () => {
        await start('/app/p/plan?in=notes')
        await press(await screen.findByRole('link', { name: '편집 이력' }))

        const rows = await waitFor(() => {
            const items = within(historyPane()).getAllByRole('listitem')
            expect(items).toHaveLength(4)
            return items
        })
        expect(rows.map((row) => row.querySelector('.font-medium')?.textContent)).toEqual(['지금 문서', '자동 저장', '회의 전', '메모를 만듦'])
        expect(within(historyPane()).getByText('지금 문서').closest('a')?.getAttribute('aria-current')).toBe('true')

        await press(within(historyPane()).getByRole('button', { name: '편집 이력 닫기' }))
        expect(window.location.search).toBe('?in=notes')
        expect(list()).toBeDefined()
    })

    test('시점을 누르면 바로 앞 시점과 견준 본문이 나온다', async () => {
        await start('/app/p/plan?in=notes&history=')
        await screen.findByRole('region', { name: '편집 이력' })
        await press(await within(historyPane()).findByRole('link', { name: /자동 저장/ }))

        const added = await waitFor(() => {
            const lines = [...versionPane().querySelectorAll('.is-added')].map(({ textContent }) => textContent)
            expect(lines).toHaveLength(2)
            return lines
        })
        expect(added).toEqual(['새로 쓴 줄', '또 쓴 줄'])
        expect(versionPane().querySelector('.is-removed')?.textContent).toBe('지운 줄')
        expect(within(versionPane()).getByText('더한 줄 2개, 지운 줄 1개')).toBeDefined()
        expect(within(versionPane()).getByText('처음 계획').className).toContain('line-through')
        expect(within(historyPane()).getByLabelText('더한 줄 2개, 지운 줄 1개').textContent).toBe('+2 -1')

        await press(within(versionPane()).getAllByRole('switch', { name: '바뀐 것만' })[0]!)
        expect(versionPane().querySelector('.is-changed-only .is-same')?.textContent).toBe('그대로인 줄')
    })

    test('첫 시점은 견줄 것 없이 본문만 보인다', async () => {
        await start('/app/p/plan?in=notes&history=first')

        expect(await screen.findByText('지운 줄')).toBeDefined()
        expect(versionPane().querySelector('.is-added, .is-removed')).toBeNull()
        expect(within(versionPane()).queryByRole('switch')).toBeNull()
    })

    test('되돌리면 본문이 바뀌고, 바로 되돌리기 전으로 돌아올 수 있다', async () => {
        const hub = await start('/app/p/plan?in=notes&history=first')
        await screen.findByText('지운 줄')
        await press(within(versionPane()).getAllByRole('button', { name: '이 시점으로 되돌리기' })[0]!)

        await waitFor(() => expect(showToast.success).toHaveBeenCalled())
        expect(JSON.stringify(hub.getBody('plan'))).toContain('지운 줄')
        expect(window.location.search).toBe('?in=notes')
        expect(hub.getHistory('plan')[0]).toMatchObject({ reason: 'restore' })

        await act(async () => showToast.success.mock.lastCall?.[1]?.action.onClick())
        await waitFor(() => expect(JSON.stringify(hub.getBody('plan'))).toContain('지금 쓴 줄'))
    })

    test('지금 시점을 이름을 붙여 남기고, 이름을 바꾸고, 지운다', async () => {
        const hub = await start('/app/p/plan?in=notes&history=')
        await screen.findByRole('region', { name: '편집 이력' })
        await within(historyPane()).findByText('회의 전')
        await press(within(historyPane()).getByRole('button', { name: '지금 시점 남기기' }))
        await act(async () => fireEvent.change(await screen.findByRole('textbox', { name: '이름' }), { target: { value: '보내기 전' } }))
        await press(screen.getByRole('button', { name: '남기기' }))
        expect(await within(historyPane()).findByText('보내기 전')).toBeDefined()

        await choose(await openMenu(within(historyPane()).getByText('회의 전')), '시점 이름 바꾸기')
        await act(async () => fireEvent.change(await screen.findByRole('textbox', { name: '이름' }), { target: { value: '첫 안' } }))
        await press(screen.getByRole('button', { name: '바꾸기' }))
        const renamed = await within(historyPane()).findByText('첫 안')

        await choose(await openMenu(renamed), '시점 지우기')
        await confirm('지우기')
        await waitFor(() => expect(within(historyPane()).queryByText('첫 안') === null).toBe(true))
        expect(hub.getHistory('plan').some((entry) => 'content' in entry && entry.id === 'first')).toBe(false)
    })

    test('연결이 없으면 그렇다고 알리고, 지금 문서는 그대로 고칠 수 있다', async () => {
        const hub = await start('/app/p/plan?in=notes')
        await screen.findByText('지금 쓴 줄')
        hub.setOffline(true)
        await press(screen.getByRole('link', { name: '편집 이력' }))

        expect(await within(historyPane()).findByText('편집 이력을 불러오지 못했습니다')).toBeDefined()
        expect(screen.getByText('지금 쓴 줄')).toBeDefined()
    })
})

describe('보관', () => {
    test('메모를 보관하면 목록에서 빠지고, 보관함에서 다시 푼다', async () => {
        const hub = await start('/app/all')
        await choose(await openMenu(await within(list()).findByText('계획')), '보관하기')
        expect(within(list()).queryByText('계획') === null).toBe(true)

        await press(within(nav()!).getByRole('link', { name: /보관/ }))
        expect(window.location.pathname).toBe('/app/archive')
        await choose(await openMenu(within(list()).getByText('계획')), '보관 풀기')
        expect(within(list()).getByText('보관한 것이 없습니다')).toBeDefined()
        expect(within(nav()!).queryByRole('link', { name: /보관/ }) === null).toBe(true)
        await waitFor(() => expect(hub.sent.map(({ type }) => type)).toEqual(['page.archive', 'page.unarchive']))
    })

    test('폴더를 보관하면 폴더 하나로 보이고 안의 메모 수를 센다', async () => {
        await start('/app/archive', {
            pages: PAGES.map((page) => (['work', 'report'].includes(page.id) ? { ...page, archivedAt: LONG_AGO } : page)),
        })

        expect(await within(list()).findByText('업무')).toBeDefined()
        expect(within(list()).getByText('메모 1개')).toBeDefined()
        expect(within(list()).queryByText('보고') === null).toBe(true)
    })
})

describe('휴지통', () => {
    const inTrash = (id: string, title: string, expiresAt: string) =>
        createMemoPage({ id, title, parentId: 'notes', trashedAt: LONG_AGO, trashRootId: id, expiresAt })
    const NEXT_YEAR = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString()

    test('하나를 완전히 지운다. 남은 날도 보인다', async () => {
        const hub = await start('/app/trash', { pages: [...PAGES, inTrash('quote', '견적', NEXT_YEAR), inTrash('receipt', '영수증', NEXT_YEAR)] })
        const row = await within(list()).findByText('견적')
        expect(within(list()).getAllByText(/5일 남음/)).toHaveLength(2)

        await choose(await openMenu(row), '완전히 지우기')
        await confirm('완전히 지우기')
        await waitFor(() => expect(within(list()).queryByText('견적') === null).toBe(true))
        expect(hub.deletedIds).toEqual(['quote'])
        expect(within(list()).getByText('영수증')).toBeDefined()
    })

    test('비우면 기한이 지나 목록에서 빠진 것까지 지운다', async () => {
        const hub = await start('/app/trash', { pages: [...PAGES, inTrash('quote', '견적', NEXT_YEAR), inTrash('old', '옛것', LONG_AGO)] })
        await within(list()).findByText('견적')
        expect(within(list()).queryByText('옛것') === null).toBe(true)
        expect(within(list()).getByText(/30일이 지나/).textContent).toContain('1개')

        await press(within(list()).getByRole('button', { name: '휴지통 비우기' }))
        expect((await screen.findByRole('alertdialog')).textContent).toContain('항목 2개')
        await confirm('비우기')
        await waitFor(() => expect(within(list()).queryByText('휴지통이 비어 있습니다') === null).toBe(false))
        expect(hub.deletedIds).toEqual(['quote', 'old'])
        expect(within(list()).queryByText(/30일이 지나/) === null).toBe(true)
    })

    test('연결이 없으면 지우지 않고 알린다', async () => {
        const hub = await start('/app/trash', { pages: [...PAGES, inTrash('quote', '견적', NEXT_YEAR)] })
        await within(list()).findByText('견적')
        hub.setOffline(true)
        await press(within(list()).getByRole('button', { name: '휴지통 비우기' }))
        await confirm('비우기')

        await waitFor(() => expect(showToast.error).toHaveBeenCalledWith('지우지 못했습니다. 연결을 확인하고 다시 시도하세요.'))
        expect(within(list()).getByText('견적')).toBeDefined()
    })
})

test('메모를 Markdown 으로 복사한다', async () => {
    const write = mock(async (items: ClipboardItem[]) => void (await items[0]?.getType('text/plain')))
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { write } })
    const hub = await start('/app/p/plan?in=notes')
    await screen.findByText('지금 쓴 줄')
    await choose(await openButtonMenu(screen.getByRole('button', { name: '더 보기' })), 'Markdown 으로 복사')

    await waitFor(() => expect(showToast.success).toHaveBeenCalledWith('Markdown 으로 복사했습니다'))
    expect(await (await write.mock.lastCall?.[0][0]?.getType('text/plain'))?.text()).toBe('# 계획\n\n본문\n')
    expect(hub.markdowns).toEqual(['plan'])
})
