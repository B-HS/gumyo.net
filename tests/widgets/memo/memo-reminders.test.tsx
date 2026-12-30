import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import * as sonner from 'sonner'
import type { Editor, JSONContent } from '@tiptap/core'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { SetLocaleContext } from '@shared/i18n/use-set-locale'
import memoKo from '@shared/memo/messages/ko.json'
import { createMemoFolder, createMemoPage } from '@tests/support/create-memo-page'
import { createMemoNotification, createMemoSchedule } from '@tests/support/fake-memo-notifications'
import { createMemoProperty, createMemoSource, createMemoView } from '@tests/support/create-memo-source'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeMemoHub } from '@tests/support/fake-memo-hub'
import { mockMemoNavigation } from '@tests/support/memo-navigation'
import { mockNextIntl } from '@tests/support/next-intl'

const PATIENCE = { timeout: 10_000 }
const USER = { id: 'user-1', name: '김하늘', email: 'sky@example.com', role: 'admin' }

mock.module('sonner', () => ({ ...sonner, toast: Object.assign(mock(), { success: mock(), error: mock() }) }))
mock.module('@entities/auth/auth-client', () => ({
    authClient: { signOut: mock(), getSession: async () => ({ data: { user: USER, permissions: {} }, error: null }) },
}))
mockMemoNavigation()
mockNextIntl(memoKo)

const { MemoApp } = await import('@widgets/memo/memo-app/memo-app.client')

const paragraph = (id: string, ...content: JSONContent[]) => ({ type: 'paragraph', attrs: { id }, content })
const text = (value: string) => ({ type: 'text', text: value })
const ONE_DAY = { from: '2027-02-03', to: null, timeZone: null }

const PAGES = [
    createMemoFolder({ id: 'notes', systemName: 'notes', title: '메모', position: 'a0' }),
    createMemoPage({ id: 'week', title: '주간 회의', parentId: 'notes' }),
    createMemoPage({ id: 'trip', title: '여행 준비', parentId: 'notes' }),
    createMemoPage({ id: 'tasks', kind: 'database', title: '할 일', parentId: 'notes' }),
    createMemoPage({ id: 'one', title: '표 화면', parentId: 'tasks', sourceId: 'rows', values: { due: { date: ONE_DAY } } }),
]
const SOURCES = [
    createMemoSource({
        id: 'rows',
        databaseId: 'tasks',
        properties: [createMemoProperty('title', { id: 'name', name: '이름' }), createMemoProperty('date', { id: 'due', name: '기한' })],
    }),
]
const VIEWS = [createMemoView({ id: 'all', pageId: 'tasks', sourceId: 'rows' })]
const NOTIFICATIONS = [
    createMemoNotification({ id: 3, pageId: 'week', pageTitle: '주간 회의', scheduleId: 's-1', data: { at: '2026-12-29T00:00:00.000Z' } }),
    createMemoNotification({
        id: 2,
        kind: 'comment',
        pageId: 'trip',
        pageTitle: '여행 준비',
        actor: { name: '김서연' },
        data: { text: '표를 샀어요' },
    }),
    createMemoNotification({ id: 1, kind: null, pageTitle: '옛 메모', readAt: '2026-12-28T00:00:00.000Z' }),
    createMemoNotification({ id: 0, kind: 'webhook', data: { name: '배포 알림', webhookId: 'hook' }, readAt: '2026-12-27T00:00:00.000Z' }),
]
const SCHEDULES = [createMemoSchedule({ id: 's-1', pageId: 'week', repeat: { freq: 'WEEKLY' }, nextAt: '2027-01-05T00:00:00.000Z' })]

const body = () => screen.getByRole('region', { name: '메모 본문' })
const press = (element: HTMLElement) => act(async () => fireEvent.click(element))
const start = async (path: string, bodies: Record<string, JSONContent[]> = {}) => {
    window.history.replaceState(null, '', path)
    const hub = setUpFakeMemoHub({ pages: PAGES, sources: SOURCES, views: VIEWS, bodies, notifications: NOTIFICATIONS, schedules: SCHEDULES })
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
    return hub
}

const findText = async (name: string) => {
    const element = await within(body()).findByRole<HTMLElement & { editor: Editor }>('textbox', { name })
    return element.editor
}
const findBody = () => findText('메모 본문')

beforeEach(() => {
    window.innerWidth = 1440
})

afterEach(() => {
    cleanup()
    window.localStorage.clear()
    Reflect.deleteProperty(globalThis, 'indexedDB')
})

const pane = () => screen.getByRole('dialog', { name: '받은 알림' })
const findBell = (name = '알림, 읽지 않음 2개') => screen.findByRole('button', { name }, PATIENCE)
const isBoxGone = () => screen.queryByRole('dialog', { name: '받은 알림' }) === null
const findRow = async (name: string) => {
    const row = (await within(pane()).findByText(name)).closest('li')
    if (row === null) throw new Error(`no row: ${name}`)
    return row
}
const chooseFor = async (name: string, action: string) => {
    await act(async () => fireEvent.keyDown(await within(pane()).findByRole('button', { name: `알림 메뉴: ${name}` }), { key: 'Enter' }))
    await press(await screen.findByRole('menuitem', { name: action }))
}
const showTab = (name: string) => press(within(pane()).getByRole('radio', { name }))

describe('받은 알림', () => {
    test('무엇이 왔는지 보이고, 누르면 읽고 그 메모를 연다', async () => {
        const hub = await start('/app/inbox')
        expect(within(await findRow('여행 준비')).getByText('김서연님의 댓글: 표를 샀어요')).toBeDefined()
        expect(within(await findRow('옛 메모')).getByText('새 소식이 있습니다')).toBeDefined()
        expect(within(pane()).getByText('읽지 않음 2개')).toBeDefined()

        const webhook = within(await findRow('배포 알림'))
        expect(webhook.getByText(/^받지 못해 꺼졌습니다/)).toBeDefined()
        expect(webhook.getByRole('link').getAttribute('href')).toBe('/app/settings/webhooks/hook')

        await press(await within(await findRow('여행 준비')).findByRole('link'))
        expect(window.location.pathname + window.location.search).toBe('/app/p/trip')
        await waitFor(() => expect(isBoxGone()).toBe(true))
        expect(await findBell('알림, 읽지 않음 1개')).toBeDefined()
        expect(hub.notifications.getItems().find(({ id }) => id === 2)?.readAt).not.toBeNull()
    })

    test('메모를 보면서 종으로 열고, 닫으면 보던 메모가 그대로 있다', async () => {
        await start('/app/p/trip')
        await press(await findBell())
        expect(await findRow('주간 회의')).toBeDefined()
        await act(async () => fireEvent.keyDown(pane(), { key: 'Escape' }))
        await waitFor(() => expect(isBoxGone()).toBe(true))
        expect(window.location.pathname).toBe('/app/p/trip')
    })

    test('모두 읽으면 종의 표시가 사라진다', async () => {
        await start('/app/all')
        const bell = await findBell()
        expect(bell.querySelector('[data-slot=unread-mark]') === null).toBe(false)
        await press(bell)
        await press(within(pane()).getByRole('button', { name: '모두 읽음' }))
        const readBell = await screen.findByRole('button', { name: '알림', hidden: true })
        expect(readBell.querySelector('[data-slot=unread-mark]') === null).toBe(true)
    })

    test('받은 알림의 주소로 오면 상자를 열고, 닫으면 처음 화면의 주소가 된다', async () => {
        await start('/app/inbox')
        await findRow('주간 회의')
        await act(async () => fireEvent.keyDown(pane(), { key: 'Escape' }))
        await waitFor(() => expect(isBoxGone()).toBe(true))
        expect(window.location.pathname).toBe('/app')
    })

    test('휴대전화에서는 폴더 화면의 종이 아래에서 올라오는 창을 연다', async () => {
        window.innerWidth = 390
        await start('/app')
        await press(await findBell())
        expect(pane().getAttribute('data-slot')).toBe('drawer-content')
        await press(await within(await findRow('여행 준비')).findByRole('link'))
        expect(window.location.pathname).toBe('/app/p/trip')
        await waitFor(() => expect(isBoxGone()).toBe(true))
    })

    test('치우고 되돌린다', async () => {
        const hub = await start('/app/inbox')
        await chooseFor('여행 준비', '치우기')
        await waitFor(() => expect(within(pane()).queryAllByText('여행 준비')).toHaveLength(0))
        await showTab('치움')
        await chooseFor('여행 준비', '받은 알림으로 되돌리기')
        expect(await within(pane()).findByText('치운 알림이 없습니다')).toBeDefined()
        expect(hub.notifications.getItems().every(({ archivedAt }) => archivedAt === null)).toBe(true)
    })

    test('리마인더를 끝내면 사라지고, 미루면 예정에서 새 때가 보인다', async () => {
        const hub = await start('/app/inbox')
        const before = Date.now()
        await chooseFor('주간 회의', '1시간 뒤에 다시')
        await waitFor(() => expect(within(pane()).queryAllByText('주간 회의')).toHaveLength(0))
        const until = Date.parse(hub.notifications.getSchedules()[0]?.nextAt ?? '')
        expect(until - before).toBeGreaterThanOrEqual(3_600_000)
        expect(until - before).toBeLessThan(3_700_000)

        await showTab('예정')
        expect(within(await findRow('주간 회의')).getByText('리마인더, 매주')).toBeDefined()
        await chooseFor('주간 회의', '완료')
        expect(await within(pane()).findByText('울릴 리마인더가 없습니다')).toBeDefined()
    })

    test('hub 가 알리면 다시 받는다', async () => {
        const hub = await start('/app/inbox')
        await findRow('주간 회의')
        hub.notifications.add(
            createMemoNotification({ id: 4, kind: 'mention', pageTitle: '새 메모', actor: { name: '이준' }, data: { text: '봐 주세요' } }),
        )
        await waitFor(() => expect(hub.live.addresses.length).toBeGreaterThan(0), PATIENCE)
        await act(async () => hub.live.tell('notification', { notificationId: 4 }))
        expect(within(await findRow('새 메모')).getByText('이준님이 불렀습니다: 봐 주세요')).toBeDefined()
    })
})

const select = (name: string, value: string) => act(async () => fireEvent.change(screen.getByRole('combobox', { name }), { target: { value } }))

describe('날짜의 리마인더', () => {
    test('데이터베이스의 날짜에 정하고, 날을 바꿔도 남는다', async () => {
        const hub = await start('/app/p/tasks')
        const cell = () => {
            const found = within(screen.getByRole('grid', { name: '표' }))
                .getByText('표 화면')
                .closest('tr')
                ?.querySelectorAll('td')[2]
            if (found === undefined) throw new Error('no cell')
            return found
        }
        await waitFor(() => expect(cell()).toBeDefined(), PATIENCE)
        await act(async () => fireEvent.doubleClick(cell()))
        await select('리마인더', 'P1D')
        await select('반복', 'weekly')
        await waitFor(() =>
            expect(hub.getPage('one')?.values?.due).toEqual({
                date: { ...ONE_DAY, reminder: { before: 'P1D', alert: 'notification', repeat: { freq: 'WEEKLY' } } },
            }),
        )
        await press(screen.getByRole('switch', { name: '시각 넣기' }))
        await waitFor(() => expect(hub.getPage('one')?.values?.due).toMatchObject({ date: { reminder: { before: 'P1D' } } }))
        await act(async () => fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Escape' }))
        expect(within(cell()).getByRole('img', { name: '리마인더' })).toBeDefined()
    })

    test('본문에 넣은 날짜를 눌러 정한다', async () => {
        const hub = await start('/app/p/week', { week: [paragraph('w-1', text('다음 회의 '))] })
        const editor = await findBody()
        await act(async () => {
            editor.commands.focus('end')
            editor.view.dispatch(editor.state.tr.insertText('/날짜'))
        })
        await press(await screen.findByRole('option', { name: /날짜/ }))
        const today = new Date()
        await press(await within(body()).findByRole('button', { name: new RegExp(`${today.getMonth() + 1}월 ${today.getDate()}일`) }))
        await select('리마인더', 'P7D')
        expect(await within(body()).findByRole('img', { name: '리마인더' })).toBeDefined()
        await waitFor(() => {
            const date = hub.getBody('week').content?.[0]?.content?.find(({ type }) => type === 'dateMention')
            expect(date?.attrs?.reminder).toEqual({ before: 'P7D', alert: 'notification', repeat: null })
            expect(date?.attrs?.reminderId).toBeString()
        }, PATIENCE)
        await press(within(screen.getByRole('dialog', { name: '날짜' })).getByRole('button', { name: '지우기' }))
        await waitFor(() => expect(JSON.stringify(editor.getJSON())).not.toContain('dateMention'))
    })

    test('다른 앱이 적은 리마인더를 그대로 둔다', async () => {
        const date = { type: 'dateMention', attrs: { from: '2027-02-03T04:00:00.000Z', reminder: 'PT15M', reminderId: 'r-1' } }
        const hub = await start('/app/p/week', { week: [paragraph('w-1', date)] })
        const editor = await findBody()
        await act(async () => editor.commands.insertContentAt(editor.state.doc.content.size - 1, ' 끝'))
        await waitFor(() => expect(JSON.stringify(hub.getBody('week'))).toContain(' 끝'), PATIENCE)
        expect(hub.getBody('week').content?.[0]?.content?.[0]?.attrs).toMatchObject({ reminder: 'PT15M', reminderId: 'r-1' })
        await press(within(body()).getByRole('button', { name: /2월 3일/ }))
        expect(screen.getByRole<HTMLSelectElement>('combobox', { name: '리마인더' }).selectedOptions[0]?.textContent).toBe('직접 정한 때')
    })
})
