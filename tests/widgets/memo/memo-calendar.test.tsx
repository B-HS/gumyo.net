import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { SetLocaleContext } from '@shared/i18n/use-set-locale'
import memoKo from '@shared/memo/messages/ko.json'
import { createMemoFolder, createMemoPage } from '@tests/support/create-memo-page'
import { createMemoProperty, createMemoSource } from '@tests/support/create-memo-source'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { createFakeEvent, type FakeCalendar } from '@tests/support/fake-memo-calendar'
import { setUpFakeMemoHub } from '@tests/support/fake-memo-hub'
import { createMemoSchedule } from '@tests/support/fake-memo-notifications'
import { mockMemoNavigation } from '@tests/support/memo-navigation'
import { mockNextIntl } from '@tests/support/next-intl'
import { waitForSearch } from '@tests/support/wait-for-search'

const PATIENCE = { timeout: 10_000 }
const USER = { id: 'user-1', name: '김하늘', email: 'sky@example.com', role: 'admin' }

mock.module('@entities/auth/auth-client', () => ({
    authClient: { signOut: mock(), getSession: async () => ({ data: { user: USER, permissions: {} }, error: null }) },
}))
mockMemoNavigation()
mockNextIntl(memoKo)

const { MemoApp } = await import('@widgets/memo/memo-app/memo-app.client')

const MEETING = createFakeEvent({
    uid: 'weekly@hub',
    title: '주간 회의',
    startDate: '2027-01-05',
    startTime: '10:00',
    endTime: '11:00',
    location: '3층',
    groupId: 'work',
    rrule: { freq: 'WEEKLY', count: 3 },
})
const TRIP = createFakeEvent({ uid: 'trip@hub', title: '제주', startDate: '2027-01-14', endDate: '2027-01-17' })
const SECRET = createFakeEvent({ uid: 'secret@hub', title: '숨긴 일정', startDate: '2027-01-08', groupId: 'hidden' })

const CALENDAR: Partial<FakeCalendar> = {
    use: { state: 'on', timeZone: 'Asia/Seoul' },
    events: [MEETING, TRIP, SECRET],
    groups: [
        { id: 'work', name: '회사', color: 'bg-blue-500', sortOrder: 0, isVisible: true },
        { id: 'hidden', name: '숨김', color: 'bg-red-500', sortOrder: 1, isVisible: false },
    ],
}

const press = (element: HTMLElement) => act(async () => fireEvent.click(element))
const openMenu = (element: HTMLElement) => act(async () => fireEvent.keyDown(element, { key: 'Enter' }))

const start = async (path: string, calendar: Partial<FakeCalendar> = CALENDAR) => {
    window.history.replaceState(null, '', path)
    const hub = setUpFakeMemoHub({
        pages: [
            createMemoFolder({ id: 'notes', systemName: 'notes', title: '메모', position: 'a0' }),
            createMemoPage({ id: 'plan', title: '회의 준비', parentId: 'notes', seq: 2 }),
            createMemoPage({ id: 'tasks', kind: 'database', title: '할 일', parentId: 'notes' }),
            createMemoPage({
                id: 'report',
                title: '보고서',
                parentId: 'tasks',
                sourceId: 'rows',
                values: { due: { date: { from: '2027-01-12', to: null, timeZone: null } } },
            }),
        ],
        sources: [
            createMemoSource({
                id: 'rows',
                databaseId: 'tasks',
                properties: [
                    createMemoProperty('title', { id: 'name', name: '이름' }),
                    createMemoProperty('date', { id: 'due', name: '마감', position: 'a1' }),
                ],
            }),
        ],
        schedules: [createMemoSchedule({ id: 'ring', pageId: 'plan', nextAt: '2027-01-20T00:00:00.000Z' })],
        calendar,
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
    return hub
}

/** Keeps the message of a failed try short, because writing out a dialog with a form takes seconds. */
const waitUntilGone = (find: () => HTMLElement | null) =>
    waitFor(() => {
        if (find() !== null) throw new Error('아직 화면에 있다')
    }, PATIENCE)

const findMonth = () => screen.findByRole('grid', { name: /2027년 1월/ }, PATIENCE)
const getList = () => {
    const list = document.querySelector<HTMLElement>('[data-slot=list-column]')
    if (list === null) throw new Error('목록이 없다')
    return within(list)
}
const getSent = (hub: Awaited<ReturnType<typeof start>>, method: string, path: string) =>
    hub.calls.filter((call) => call.method === method && call.path.startsWith(path)).map(({ body }) => body)

beforeEach(() => {
    window.innerWidth = 1440
})

afterEach(() => {
    cleanup()
    mock.restore()
})

describe('월 달력', () => {
    test('일정과 행의 날짜와 리마인더가 함께 보이고, 숨긴 그룹의 일정은 보이지 않는다', async () => {
        await start('/app/calendar?day=2027-01-05')
        const month = await findMonth()
        await waitFor(() => expect(within(month).getAllByRole('link', { name: /주간 회의/ })).toHaveLength(3), PATIENCE)
        expect(within(month).getAllByRole('link', { name: /제주/ }).length).toBeGreaterThan(0)
        expect(await within(month).findByRole('link', { name: '보고서' }, PATIENCE)).toBeDefined()
        expect(await within(month).findByRole('link', { name: /09:00\s*회의 준비/ }, PATIENCE)).toBeDefined()
        expect(within(month).queryByRole('link', { name: /숨긴 일정/ })).toBeNull()
    })

    test('날을 누르면 그날의 목록이 옆에 보인다', async () => {
        await start('/app/calendar?day=2027-01-05')
        const month = await findMonth()
        await press(within(month).getByRole('button', { name: '2027년 1월 14일 목요일' }))
        expect(window.location.search).toBe('?day=2027-01-14')
        expect(await getList().findByRole('region', { name: '1월 14일 목요일' }, PATIENCE)).toBeDefined()
        expect(getList().getAllByRole('link', { name: /제주/ }).length).toBe(3)
    })

    test('다른 앱에서 일정이 바뀌면 다시 읽는다', async () => {
        const hub = await start('/app/calendar?day=2027-01-05')
        const month = await findMonth()
        await within(month).findAllByRole('link', { name: /주간 회의/ }, PATIENCE)
        hub.calendar.addEvent(createFakeEvent({ uid: 'x@hub', title: '치과', startDate: '2027-01-07' }))
        await waitFor(() => expect(hub.live.sources.size).toBe(1), PATIENCE)
        act(() => hub.live.tell('calendar', {}))
        expect(await within(month).findByRole('link', { name: '치과' }, PATIENCE)).toBeDefined()
    })
})

describe('캘린더를 쓴 적이 없는 계정', () => {
    test('먼저 묻고, 함께 보기로 하면 일정을 만들 수 있다', async () => {
        const hub = await start('/app/calendar?day=2027-01-05', { use: { state: 'ask', timeZone: 'Asia/Seoul' } })
        const question = await getList().findByRole('region', { name: '캘린더의 일정도 함께 볼까요?' }, PATIENCE)
        expect(screen.queryByRole('button', { name: '새 일정' })).toBeNull()
        await press(within(question).getByRole('button', { name: '함께 보기' }))
        expect(hub.settingsChanges).toEqual([{ showsCalendar: true }])
        expect(await screen.findByRole('button', { name: '새 일정' }, PATIENCE)).toBeDefined()
        expect(getList().queryByRole('region', { name: '캘린더의 일정도 함께 볼까요?' })).toBeNull()
    })

    test('쓰지 않기로 하면 묻지 않고 메모의 날짜만 보인다', async () => {
        const hub = await start('/app/calendar?day=2027-01-05', { use: { state: 'ask', timeZone: 'Asia/Seoul' } })
        await press(await getList().findByRole('button', { name: '쓰지 않기' }, PATIENCE))
        await waitUntilGone(() => getList().queryByRole('button', { name: '쓰지 않기' }))
        expect(await within(await findMonth()).findByRole('link', { name: '보고서' }, PATIENCE)).toBeDefined()
        expect(hub.calls.some(({ path }) => path.startsWith('/api/calendar/'))).toBe(false)
    })
})

describe('일정', () => {
    test('만들면 캘린더에 저장하고 그 일정을 연다', async () => {
        const hub = await start('/app/calendar?day=2027-01-06')
        await press(await screen.findByRole('button', { name: '새 일정' }, PATIENCE))
        const dialog = await screen.findByRole('dialog', { name: '일정 만들기' }, PATIENCE)
        await press(within(dialog).getByRole('button', { name: '저장' }))
        expect(await within(dialog).findByText('제목을 적으세요.', undefined, PATIENCE)).toBeDefined()
        fireEvent.change(within(dialog).getByRole('textbox', { name: '제목' }), { target: { value: '점심' } })
        await press(within(dialog).getByRole('button', { name: '저장' }))
        await waitUntilGone(() => screen.queryByRole('dialog'))
        expect(getSent(hub, 'POST', '/api/calendar/events/create')).toMatchObject([
            { title: '점심', startDate: '2027-01-06', endDate: '2027-01-07', isAllDay: true },
        ])
        expect(await getList().findByRole('heading', { name: '점심' }, PATIENCE)).toBeDefined()
    })

    test('반복하는 일정은 어디까지 고칠지 정하고, 하나만 고치면 새 일정을 연다', async () => {
        const hub = await start('/app/calendar?event=weekly%40hub&on=2027-01-12')
        await press(await getList().findByRole('button', { name: '일정 고치기' }, PATIENCE))
        const dialog = await screen.findByRole('dialog', { name: '일정 고치기' }, PATIENCE)
        fireEvent.change(within(dialog).getByRole('textbox', { name: '장소' }), { target: { value: '5층' } })
        expect(within(dialog).getByRole('radio', { name: '이 일정만' }).getAttribute('aria-checked')).toBe('true')
        await press(within(dialog).getByRole('button', { name: '저장' }))
        await waitUntilGone(() => screen.queryByRole('dialog'))
        expect(getSent(hub, 'PATCH', '/api/calendar/events/weekly%40hub')).toEqual([{ location: '5층', scope: 'one', occurrenceDate: '2027-01-12' }])
        expect(window.location.search).toContain('event=weekly%40hub-1')
        expect(await getList().findByText('5층', undefined, PATIENCE)).toBeDefined()
    })

    test('지우면 그날의 목록으로 돌아간다', async () => {
        const hub = await start('/app/calendar?event=trip%40hub&on=2027-01-14')
        await openMenu(await getList().findByRole('button', { name: '일정 메뉴' }, PATIENCE))
        await press(await screen.findByRole('menuitem', { name: '일정 지우기' }))
        const dialog = await screen.findByRole('alertdialog', undefined, PATIENCE)
        expect(within(dialog).queryByRole('radio')).toBeNull()
        await press(within(dialog).getByRole('button', { name: '지우기' }))
        await waitFor(() => expect(window.location.search).toBe('?day=2027-01-14'), PATIENCE)
        expect(hub.calendar.listEvents().some(({ uid }) => uid === 'trip@hub')).toBe(false)
    })

    test('없는 일정의 주소는 없다고 알린다', async () => {
        await start('/app/calendar?event=nothing&on=2027-01-14')
        expect(await getList().findByText('일정이 없습니다', undefined, PATIENCE)).toBeDefined()
    })

    test('연결이 끊기면 본 일정은 남고 고칠 수는 없다', async () => {
        const hub = await start('/app/calendar?day=2027-01-05')
        const month = await findMonth()
        await within(month).findAllByRole('link', { name: /주간 회의/ }, PATIENCE)
        await screen.findByRole('button', { name: '새 일정' }, PATIENCE)
        hub.setOffline(true)
        await act(async () => {
            window.dispatchEvent(new Event('focus'))
            document.dispatchEvent(new Event('visibilitychange'))
        })
        await waitUntilGone(() => screen.queryByRole('button', { name: '새 일정' }))
        expect(within(month).getAllByRole('link', { name: /주간 회의/ })).toHaveLength(3)
    })
})

describe('일정과 메모 잇기', () => {
    test('회의 메모를 만들면 그 회차에 이어지고 메모에서 일정으로 돌아갈 수 있다', async () => {
        const hub = await start('/app/calendar?event=weekly%40hub&on=2027-01-12')
        await press(await getList().findByRole('button', { name: '회의 메모 만들기' }, PATIENCE))
        await waitFor(() => expect(window.location.pathname).toStartWith('/app/p/'), PATIENCE)
        expect(hub.calendar.listConnections()).toMatchObject([{ uid: 'weekly@hub', occurrenceDate: '2027-01-12' }])
        expect((await screen.findAllByText('주간 회의 2027.01.12', undefined, PATIENCE)).length).toBeGreaterThan(0)
        const connected = await screen.findByRole('region', { name: '이은 것' }, PATIENCE)
        await press(within(connected).getByRole('link', { name: /주간 회의/ }))
        expect(await getList().findByRole('link', { name: '주간 회의 2027.01.12' }, PATIENCE)).toBeDefined()
    })

    test('메모에서 일정을 찾아 잇고 끊는다', async () => {
        const hub = await start('/app/p/plan?in=notes')
        await openMenu(await screen.findByRole('button', { name: '더 보기' }, PATIENCE))
        await press(await screen.findByRole('menuitem', { name: '일정, 메일, 파일 잇기' }))
        const dialog = await screen.findByRole('dialog', { name: '일정, 메일, 파일 잇기' }, PATIENCE)
        fireEvent.change(await within(dialog).findByRole('searchbox', { name: '일정 찾기' }, PATIENCE), { target: { value: '제주' } })
        await waitForSearch(hub.calls, '/api/calendar/events/search', '제주')
        await press(await within(dialog).findByRole('button', { name: /제주/ }, PATIENCE))
        const connected = await screen.findByRole('region', { name: '이은 것' }, PATIENCE)
        expect(hub.calendar.listConnections()).toMatchObject([{ pageId: 'plan', uid: 'trip@hub', occurrenceDate: null }])
        await press(within(connected).getByRole('button', { name: '제주: 연결 끊기' }))
        await waitUntilGone(() => screen.queryByRole('region', { name: '이은 것' }))
        expect(hub.calendar.listConnections()).toEqual([])
    })

    test('일정에서 있는 메모를 골라 잇는다', async () => {
        const hub = await start('/app/calendar?event=trip%40hub&on=2027-01-14')
        await press(await getList().findByRole('button', { name: '있는 메모 잇기' }, PATIENCE))
        const dialog = await screen.findByRole('dialog', { name: '있는 메모 잇기' }, PATIENCE)
        await press(await within(dialog).findByRole('button', { name: /회의 준비/ }, PATIENCE))
        expect(await getList().findByRole('link', { name: '회의 준비' }, PATIENCE)).toBeDefined()
        expect(hub.calendar.listConnections()).toMatchObject([{ pageId: 'plan', uid: 'trip@hub', occurrenceDate: null }])
    })
})
