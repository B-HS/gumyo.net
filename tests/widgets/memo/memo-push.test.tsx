import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import * as sonner from 'sonner'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { SetLocaleContext } from '@shared/i18n/use-set-locale'
import { OPEN_MESSAGE_TYPE } from '@shared/memo/constants/offline'
import memoKo from '@shared/memo/messages/ko.json'
import { createMemoFolder, createMemoPage } from '@tests/support/create-memo-page'
import { createMemoProperty, createMemoSource, createMemoView } from '@tests/support/create-memo-source'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeMemoHub } from '@tests/support/fake-memo-hub'
import { createMemoNotification } from '@tests/support/fake-memo-notifications'
import { setUpFakePush } from '@tests/support/fake-push'
import { mockMemoNavigation } from '@tests/support/memo-navigation'
import { mockNextIntl } from '@tests/support/next-intl'

const PATIENCE = { timeout: 10_000 }
const USER = { id: 'user-1', name: '김하늘', email: 'sky@example.com', role: 'admin' }
const DEVICE_ID_KEY = 'memo-device-id'

const toast = Object.assign(mock(), { success: mock(), error: mock() })
mock.module('sonner', () => ({ ...sonner, toast }))
mock.module('@entities/auth/auth-client', () => ({
    authClient: { signOut: mock(), getSession: async () => ({ data: { user: USER, permissions: {} }, error: null }) },
}))
mockMemoNavigation()
mockNextIntl(memoKo)

const { MemoApp } = await import('@widgets/memo/memo-app/memo-app.client')
const { forgetPush } = await import('@features/memo/push/push-subscription')

const PAGES = [
    createMemoFolder({ id: 'notes', systemName: 'notes', title: '메모', position: 'a0' }),
    createMemoPage({ id: 'week', title: '주간 회의', parentId: 'notes' }),
    createMemoPage({ id: 'tasks', kind: 'database', title: '할 일', parentId: 'notes' }),
    createMemoPage({
        id: 'one',
        title: '표 화면',
        parentId: 'tasks',
        sourceId: 'rows',
        values: { due: { date: { from: '2027-02-03', to: null, timeZone: null } } },
    }),
    createMemoPage({ id: 'report', title: '주간 보고', parentId: 'tasks', sourceId: 'rows', isTemplate: true }),
]
const SOURCES = [
    createMemoSource({
        id: 'rows',
        databaseId: 'tasks',
        properties: [createMemoProperty('title', { id: 'name', name: '이름' }), createMemoProperty('date', { id: 'due', name: '기한' })],
    }),
]
const VIEWS = [createMemoView({ id: 'all', pageId: 'tasks', sourceId: 'rows' })]
const PHONE = { id: 'phone', name: 'Safari, iPhone', isReachable: true, lastUsedAt: '2026-12-28T00:00:00.000Z' }
const OLD = { id: 'old', name: 'Firefox, Windows', isReachable: false, lastUsedAt: '2026-10-01T00:00:00.000Z' }
const NOTIFICATIONS = [
    createMemoNotification({ id: 3, pageId: 'week', pageTitle: '주간 회의', scheduleId: 's-1' }),
    createMemoNotification({ id: 2, pageId: 'week', pageTitle: '주간 회의', readAt: '2026-12-28T00:00:00.000Z' }),
]

const press = (element: HTMLElement) => act(async () => fireEvent.click(element))
const start = async (path: string, options: { devices?: (typeof PHONE)[] } = {}) => {
    window.history.replaceState(null, '', path)
    const hub = setUpFakeMemoHub({ pages: PAGES, sources: SOURCES, views: VIEWS, notifications: NOTIFICATIONS, ...options })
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

const state: { push: ReturnType<typeof setUpFakePush> | null } = { push: null }
const setUpPush = (options?: Parameters<typeof setUpFakePush>[0]) => {
    state.push = setUpFakePush(options)
    return state.push
}

beforeEach(() => {
    window.innerWidth = 1440
    toast.mockClear()
    toast.success.mockClear()
    toast.error.mockClear()
})

afterEach(() => {
    cleanup()
    state.push?.restore()
    state.push = null
    window.localStorage.clear()
    Reflect.deleteProperty(globalThis, 'indexedDB')
})

const openSettings = async () => {
    await press(await screen.findByRole('link', { name: '알림 설정' }))
    return within(await screen.findByRole('region', { name: '알림' }))
}
const HERE = '이 브라우저에서 알림 받기'

describe('이 브라우저의 알림', () => {
    test('켜면 hub 의 열쇠로 구독하고, 끄면 구독과 기기를 함께 지운다', async () => {
        const push = setUpPush()
        const hub = await start('/app/inbox')
        const dialog = await openSettings()
        expect(await dialog.findByText('아직 알림을 받는 기기가 없습니다.')).toBeDefined()
        await press(await dialog.findByRole('switch', { name: HERE }))
        await waitFor(() => expect(dialog.getByRole('switch', { name: HERE }).getAttribute('aria-checked')).toBe('true'))
        expect([...(push.state.key ?? [])]).toEqual([4, 5, 6])
        expect(hub.devices.state.items.map(({ id }) => id)).toEqual([window.localStorage.getItem(DEVICE_ID_KEY) ?? ''])
        expect(await dialog.findByText('이 브라우저')).toBeDefined()

        await press(dialog.getByRole('switch', { name: HERE }))
        await waitFor(() => expect(hub.devices.state.items).toEqual([]))
        expect(push.state.subscription).toBeNull()
        expect(window.localStorage.getItem(DEVICE_ID_KEY)).toBeNull()
    })

    test('사용자가 허용하지 않으면 켤 수 없다고 알린다', async () => {
        setUpPush({ answer: 'denied' })
        const hub = await start('/app/inbox')
        const dialog = await openSettings()
        await press(await dialog.findByRole('switch', { name: HERE }))
        expect(await dialog.findByText(/브라우저 설정에서 이 사이트의 알림이 막혀/)).toBeDefined()
        expect(dialog.getByRole<HTMLButtonElement>('switch', { name: HERE }).disabled).toBe(true)
        expect(hub.devices.state.items).toEqual([])
    })

    test('알림이 없는 브라우저에서는 이유를 보인다', async () => {
        await start('/app/inbox')
        const dialog = await openSettings()
        expect(await dialog.findByText(/홈 화면에 추가한 메모에서 켭니다/)).toBeDefined()
        expect(dialog.getByRole<HTMLButtonElement>('switch', { name: HERE }).disabled).toBe(true)
    })

    test('다른 사람이 쓰던 id 면 새 id 로 알린다', async () => {
        setUpPush({ permission: 'granted' })
        const hub = await start('/app/inbox')
        window.localStorage.setItem(DEVICE_ID_KEY, 'theirs')
        hub.devices.taken.add('theirs')
        const dialog = await openSettings()
        await press(await dialog.findByRole('switch', { name: HERE }))
        await waitFor(() => expect(hub.devices.state.items).toHaveLength(1))
        expect(hub.devices.state.items[0]?.id).not.toBe('theirs')
    })

    test('로그아웃하면 구독이 남지 않는다', async () => {
        const push = setUpPush()
        await start('/app/inbox')
        await press(await (await openSettings()).findByRole('switch', { name: HERE }))
        await waitFor(() => expect(push.state.subscription).not.toBeNull())
        await act(async () => forgetPush())
        expect(push.state.subscription).toBeNull()
        expect(window.localStorage.getItem(DEVICE_ID_KEY)).toBeNull()
    })
})

test('기기에 시험 알림을 보내고, 쓰지 않는 기기를 뺀다', async () => {
    const hub = await start('/app/inbox', { devices: [PHONE, OLD] })
    const dialog = await openSettings()
    expect(await dialog.findByText(/알림 꺼짐/)).toBeDefined()
    expect(dialog.getByRole<HTMLButtonElement>('button', { name: 'Firefox, Windows에 시험 알림 보내기' }).disabled).toBe(true)
    await press(dialog.getByRole('button', { name: 'Safari, iPhone에 시험 알림 보내기' }))
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('시험 알림을 보냈습니다'))
    await press(dialog.getByRole('button', { name: 'Firefox, Windows 빼기' }))
    await waitFor(() => expect(dialog.queryAllByText('Firefox, Windows')).toHaveLength(0))
    expect(hub.devices.state.items.map(({ id }) => id)).toEqual(['phone'])
})

test('제목을 숨기는 설정은 모든 기기에 적용된다', async () => {
    const hub = await start('/app/inbox')
    const dialog = await openSettings()
    await press(await dialog.findByRole('switch', { name: '알림에서 제목 숨기기' }))
    await waitFor(() => expect(hub.settingsChanges).toEqual([{ hidesTitles: true }]))
})

test('처음 리마인더를 정할 때 한 번만 권하고, 누르기 전에는 브라우저가 묻지 않는다', async () => {
    const push = setUpPush()
    await start('/app/p/tasks')
    const grid = await screen.findByRole('grid', { name: '표' }, PATIENCE)
    const cell = (await within(grid).findByText('표 화면')).closest('tr')?.querySelectorAll('td')[2]
    if (cell === undefined) throw new Error('no cell')
    await act(async () => fireEvent.doubleClick(cell))
    const choose = (value: string) => act(async () => fireEvent.change(screen.getByRole('combobox', { name: '리마인더' }), { target: { value } }))
    await choose('P1D')
    await choose('none')
    await choose('P1D')
    expect(toast).toHaveBeenCalledTimes(1)
    expect(push.state.asked).toBe(0)
    const { action } = toast.mock.calls[0]?.[1] as { action: { onClick: () => void } }
    await act(async () => action.onClick())
    await waitFor(() => expect(push.state.subscription).not.toBeNull())
})

test('다른 곳에서 읽은 알림은 화면에서 걷고, 누른 알림의 메모를 연다', async () => {
    const push = setUpPush({ permission: 'granted' })
    push.show({ notificationId: 2 })
    push.show({ notificationId: 3 })
    push.show({ notificationId: 9 })
    await start('/app/inbox')
    await waitFor(() => expect(push.state.shown.map(({ data }) => data)).toEqual([{ notificationId: 3 }, { notificationId: 9 }]))

    await act(async () => push.tell({ type: 'other', href: '/app/p/tasks' }))
    expect(window.location.pathname).toBe('/app/inbox')
    await act(async () => push.tell({ type: OPEN_MESSAGE_TYPE, href: '/app/p/week?in=inbox' }))
    expect(window.location.pathname).toBe('/app/p/week')
})

test('템플릿이 정한 때마다 행을 만들게 하고 멈춘다', async () => {
    const hub = await start('/app/p/tasks')
    await screen.findByRole('grid', { name: '표' }, PATIENCE)
    const openTemplates = async () => {
        await act(async () => fireEvent.keyDown(await screen.findByRole('button', { name: /템플릿/ }), { key: 'Enter' }))
        await press(await screen.findByRole('menuitem', { name: '템플릿 고치기' }))
    }
    await openTemplates()
    await press(await screen.findByRole('button', { name: '주간 보고 저절로 만들기' }))
    const form = within(await screen.findByRole('dialog', { name: '저절로 행 만들기' }))
    await act(async () => fireEvent.change(await form.findByRole('combobox', { name: '반복' }), { target: { value: 'weekdays' } }))
    await press(form.getByRole('button', { name: '저장' }))

    const list = within(await screen.findByRole('dialog', { name: '템플릿' }))
    expect(await list.findByText('평일마다')).toBeDefined()
    expect(hub.notifications.getSchedules()).toMatchObject([
        { pageId: 'report', kind: 'template', repeat: { freq: 'WEEKLY', byDay: ['MO', 'TU', 'WE', 'TH', 'FR'] } },
    ])

    await press(list.getByRole('button', { name: '주간 보고 저절로 만들기' }))
    const again = within(await screen.findByRole('dialog', { name: '저절로 행 만들기' }))
    const choice = await again.findByRole<HTMLSelectElement>('combobox', { name: '반복' })
    expect(choice.value).toBe('weekdays')
    await act(async () => fireEvent.change(choice, { target: { value: 'none' } }))
    await press(again.getByRole('button', { name: '저장' }))
    await waitFor(() => expect(hub.notifications.getSchedules()).toEqual([]))
})
