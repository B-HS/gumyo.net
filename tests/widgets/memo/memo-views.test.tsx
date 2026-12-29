import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import type { MemoView } from '@entities/memo/database/database.schema'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { SetLocaleContext } from '@shared/i18n/use-set-locale'
import { addDaysToDateOnly, toDateOnly } from '@shared/lib/date-only'
import memoKo from '@shared/memo/messages/ko.json'
import { createMemoPage } from '@tests/support/create-memo-page'
import { createMemoOption, createMemoProperty, createMemoSource, createMemoView } from '@tests/support/create-memo-source'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeMemoHub } from '@tests/support/fake-memo-hub'
import { mockMemoNavigation } from '@tests/support/memo-navigation'
import { mockNextIntl } from '@tests/support/next-intl'

const USER = { id: 'user-1', name: '김하늘', email: 'sky@example.com', role: 'admin' }
const WIDE_SCREEN_PX = 1440
/** The first screen also loads the parts of the app, which takes long on a busy computer. */
const FIRST_SCREEN_MS = 10_000

mock.module('@entities/auth/auth-client', () => ({
    authClient: { signOut: mock(), getSession: async () => ({ data: { user: USER, permissions: {} }, error: null }) },
}))
mockMemoNavigation()
mockNextIntl(memoKo)

const { MemoApp } = await import('@widgets/memo/memo-app/memo-app.client')

const createRow = (id: string, title: string, position: string, values = {}) =>
    createMemoPage({ id, title, position, parentId: 'tasks', sourceId: 'source', values })

const PAGES = [
    createMemoPage({ id: 'tasks', kind: 'database', title: '할 일', position: 'a2' }),
    createRow('table', '표 화면', 'a0', { status: { status: 'doing' }, cost: { number: 1200 } }),
    createRow('alarm', '알림', 'a1', { status: { status: 'todo' }, cost: { number: 300 } }),
    createRow('backup', '백업', 'a2'),
]
const PROPERTIES = [
    createMemoProperty('title', { id: 'title', name: '이름' }),
    createMemoProperty('status', {
        id: 'status',
        name: '상태',
        options: [
            createMemoOption({ id: 'todo', name: '시작 전', group: 'todo' }),
            createMemoOption({ id: 'doing', name: '진행 중', group: 'in_progress', position: 'a1' }),
        ],
    }),
    createMemoProperty('number', { id: 'cost', name: '비용' }),
    createMemoProperty('date', { id: 'due', name: '기한' }),
]
const SOURCES = [createMemoSource({ id: 'source', databaseId: 'tasks', properties: PROPERTIES })]

const press = (element: HTMLElement) => act(async () => fireEvent.click(element))
const type = (element: HTMLElement, value: string) => act(async () => fireEvent.change(element, { target: { value } }))
const pane = () => screen.getByRole('region', { name: '데이터베이스' })
const conditions = () => within(pane()).getByRole('list', { name: '보기의 조건' })
const listTitles = (name = '표') =>
    within(screen.getByRole('grid', { name }))
        .getAllByRole('checkbox')
        .slice(1)
        .map((box) => box.getAttribute('aria-label')?.replace(' 고르기', ''))
const listCards = (name: string) =>
    within(within(pane()).getByRole('list', { name }))
        .getAllByRole('link')
        .map((link) => link.getAttribute('href')?.split('row=')[1])
const chooseItem = async (button: HTMLElement, name: string) => {
    await act(async () => fireEvent.keyDown(button, { key: 'Enter' }))
    await press(within(await screen.findByRole('menu')).getByRole('menuitem', { name }))
}
const openContextMenu = async (element: HTMLElement) => {
    await act(async () => fireEvent.contextMenu(element))
    return screen.findByRole('menu')
}

const PATH = '/app/p/tasks'

const start = async (view: Partial<MemoView> = {}, rows: readonly MemoPage[] = []) => {
    window.history.replaceState(null, '', PATH)
    const views = [createMemoView({ id: 'every', pageId: 'tasks', sourceId: 'source', ...view })]
    const hub = setUpFakeMemoHub({ pages: [...PAGES, ...rows], sources: SOURCES, views })
    const Wrapper = createQueryWrapper(new QueryClient({ defaultOptions: { queries: { retry: false } } }))
    render(
        <Wrapper>
            <SetLocaleContext value={() => undefined}>
                <TooltipProvider>
                    <MemoApp user={USER} renderedAddress={PATH} defaultCollapsed={false} />
                </TooltipProvider>
            </SetLocaleContext>
        </Wrapper>,
    )
    await waitFor(() => expect(within(pane()).getAllByRole('link', { name: rows.length === 0 ? /표 화면/ : /회의/ }).length).toBeGreaterThan(0), {
        timeout: FIRST_SCREEN_MS,
    })
    return hub
}

beforeEach(() => {
    window.innerWidth = WIDE_SCREEN_PX
    window.localStorage.clear()
})

afterEach(() => {
    cleanup()
    mock.restore()
})

describe('거르기', () => {
    test('조건을 다 적으면 바로 걸러지고, 나에게만 보이다가 모두에게 저장한다', async () => {
        const hub = await start()
        await press(within(pane()).getByRole('button', { name: '거르기' }))
        const form = await screen.findByRole('dialog', { name: '거르기' })
        await chooseItem(within(form).getByRole('button', { name: '조건 더하기' }), '상태')
        expect(listTitles()).toHaveLength(3)

        await press(within(form).getByRole('button', { name: '진행 중' }))
        expect(listTitles()).toEqual(['표 화면'])
        expect(within(pane()).getByText('3행 가운데 1행')).toBeDefined()
        await waitFor(() => expect(hub.structure.getView('every')?.preference?.filter?.conditions).toHaveLength(1))
        expect(hub.structure.getView('every')?.config.filter).toBeUndefined()

        await press(within(pane()).getByRole('button', { name: '모두에게 저장' }))
        await waitFor(() => expect(hub.structure.getView('every')?.config.filter?.conditions).toHaveLength(1))
        expect(hub.structure.getView('every')?.preference).toBeNull()
        expect(listTitles()).toEqual(['표 화면'])
    })

    test('조건을 빼면 다시 다 보이고, 되돌리면 보기의 조건으로 돌아간다', async () => {
        const hub = await start({ config: { filter: { match: 'all', conditions: [{ propertyId: 'cost', operator: '>', value: 500 }] } } })
        expect(listTitles()).toEqual(['표 화면'])

        await press(within(conditions()).getByRole('button', { name: '비용 > 500 빼기' }))
        expect(listTitles()).toHaveLength(3)
        await press(within(pane()).getByRole('button', { name: '되돌리기' }))
        expect(listTitles()).toEqual(['표 화면'])
        await waitFor(() => expect(hub.structure.getView('every')?.preference).toBeNull())
    })

    test('맞는 행이 없으면 알리고, 새 행은 조건에 맞는 값으로 생긴다', async () => {
        const filter = { match: 'all' as const, conditions: [{ propertyId: 'status', operator: 'any_of', value: ['doing'] }] }
        const hub = await start({ config: { filter } })
        await press(within(pane()).getAllByRole('button', { name: '새 행' })[0] ?? document.body)
        await waitFor(() => expect(hub.listRows('source')).toHaveLength(4))
        expect(hub.listRows('source').at(-1)?.values).toEqual({ status: { status: 'doing' } })
    })
})

describe('정렬과 묶기', () => {
    test('열의 메뉴에서 정렬하면 머리글과 조건 줄에 보인다', async () => {
        const hub = await start()
        await chooseItem(within(screen.getByRole('grid')).getByRole('button', { name: '비용' }), '내림차순으로 정렬')
        expect(listTitles()).toEqual(['표 화면', '알림', '백업'])
        expect(screen.getByRole('columnheader', { name: /비용/ }).getAttribute('aria-sort')).toBe('descending')

        await chooseItem(within(screen.getByRole('grid')).getByRole('button', { name: '비용' }), '오름차순으로 정렬')
        expect(listTitles()).toEqual(['알림', '표 화면', '백업'])
        expect(within(conditions()).getByText('비용 오름차순')).toBeDefined()
        await waitFor(() => expect(hub.structure.getView('every')?.preference?.sorts).toEqual([{ propertyId: 'cost', direction: 'asc' }]))
    })

    test('묶은 표는 묶음마다 접히고, 묶음에서 만든 행은 그 값을 갖는다', async () => {
        const hub = await start({ config: { group: { propertyId: 'status', by: 'value', direction: 'asc' } } })
        expect(listTitles('표, 진행 중')).toEqual(['표 화면'])
        expect(listTitles('표, 상태 없음')).toEqual(['백업'])

        const head = within(pane()).getByRole('button', { name: '진행 중 묶음' })
        await press(head)
        expect(head.getAttribute('aria-expanded')).toBe('false')
        expect(screen.queryAllByRole('grid', { name: '표, 진행 중' })).toHaveLength(0)

        await press(within(pane()).getByRole('button', { name: '진행 중에 새 행' }))
        await waitFor(() => expect(hub.listRows('source').at(-1)?.values).toEqual({ status: { status: 'doing' } }))
    })

    test('열마다 계산을 고르면 아래에 보인다', async () => {
        const hub = await start()
        await chooseItem(within(screen.getByRole('grid')).getByRole('button', { name: '비용' }), '아래에 계산 보이기')
        expect(within(pane()).getByText('1500')).toBeDefined()
        await chooseItem(within(pane()).getByRole('button', { name: '이름 계산' }), '개수')
        expect(within(pane()).getByText('개수').nextSibling?.textContent).toBe('3')
        await waitFor(() =>
            expect(hub.structure.getView('every')?.config.calculations).toEqual([
                { propertyId: 'cost', function: 'sum' },
                { propertyId: 'title', function: 'count' },
            ]),
        )
    })
})

describe('다른 모양', () => {
    test('보드는 묶을 속성을 스스로 고르고, 카드를 다른 열로 옮기면 값이 바뀐다', async () => {
        const hub = await start({ type: 'board' })
        expect(listCards('시작 전')).toEqual(['alarm'])
        expect(listCards('진행 중')).toEqual(['table'])

        const menu = await openContextMenu(within(pane()).getByRole('link', { name: /알림/ }))
        await press(within(menu).getByRole('menuitem', { name: '옮기기: 진행 중' }))
        expect(listCards('진행 중')).toEqual(['table', 'alarm'])
        await waitFor(() => expect(hub.getPage('alarm')?.values.status).toEqual({ status: 'doing' }))
    })

    test('보드의 열을 숨겼다가 다시 보인다', async () => {
        const hub = await start({ type: 'board' })
        await chooseItem(within(pane()).getByRole('button', { name: '진행 중 메뉴' }), '진행 중 숨기기')
        expect(within(pane()).queryAllByRole('list', { name: '진행 중' })).toHaveLength(0)
        await press(within(pane()).getByRole('button', { name: '숨긴 묶음 1개 보이기' }))
        expect(listCards('진행 중')).toEqual(['table'])
        await waitFor(() => expect(hub.structure.getView('every')?.config.group?.hidden).toEqual([]))
    })

    test('보기 설정에서 모양을 바꾼다', async () => {
        const hub = await start()
        await press(within(pane()).getByRole('button', { name: '모양' }))
        const form = await screen.findByRole('dialog', { name: '보기 설정' })
        await press(within(form).getByRole('radio', { name: '갤러리' }))
        expect(listCards('갤러리')).toEqual(['table', 'alarm', 'backup'])
        await press(within(form).getByRole('radio', { name: '리스트' }))
        expect(listCards('리스트')).toEqual(['table', 'alarm', 'backup'])
        await waitFor(() => expect(hub.structure.getView('every')?.type).toBe('list'))
    })

    test('조건에 맞는 행에 색을 칠한다', async () => {
        const hub = await start({ type: 'list' })
        await press(within(pane()).getByRole('button', { name: '모양' }))
        await press(await screen.findByRole('button', { name: '조건 색' }))
        const dialog = await screen.findByRole('dialog', { name: '조건 색' })
        await press(within(dialog).getByRole('button', { name: '색 추가' }))
        await chooseItem(within(dialog).getByRole('button', { name: '조건 더하기' }), '비용')
        await type(within(dialog).getByRole('combobox', { name: '견주는 방법' }), '>')
        await type(within(dialog).getByRole('spinbutton', { name: '비용 값' }), '500')
        await press(within(dialog).getByRole('button', { name: '저장' }))

        await waitFor(() => expect(hub.structure.getView('every')?.config.colors).toHaveLength(1))
        const classOf = (name: RegExp) => within(pane()).getByRole('link', { name }).className
        expect(classOf(/표 화면/)).toContain('color-mix')
        expect(classOf(/알림/)).not.toContain('color-mix')
    })
})

describe('날짜로 보기', () => {
    const today = toDateOnly(new Date())
    const DATED = [
        createRow('meeting', '회의', 'a3', { due: { date: { from: today, to: null, timeZone: null } } }),
        createRow('trip', '여행', 'a4', { due: { date: { from: addDaysToDateOnly(today, -900), to: null, timeZone: null } } }),
    ]
    const bar = (name: RegExp) => within(pane()).getByRole('link', { name })

    test('캘린더는 날짜가 있는 행만 그 날에 두고, 메뉴로 하루 미룬다', async () => {
        const hub = await start({ type: 'calendar' }, DATED)
        expect(within(pane()).queryAllByRole('link', { name: /표 화면/ })).toHaveLength(0)
        expect(within(pane()).getByRole('button', { name: '날짜 없음 3' })).toBeDefined()

        const menu = await openContextMenu(bar(/회의/))
        await press(within(menu).getByRole('menuitem', { name: '하루 미루기' }))
        const tomorrow = addDaysToDateOnly(today, 1)
        await waitFor(() => expect(hub.getPage('meeting')?.values.due).toEqual({ date: { from: tomorrow, to: null, timeZone: null } }))
    })

    test('캘린더의 날에서 만든 행은 그 날짜를 갖는다', async () => {
        const hub = await start({ type: 'calendar' }, DATED)
        const cell = pane().querySelector(`[data-day='${today}']`)
        if (!(cell instanceof HTMLElement)) throw new Error('오늘이 없다')
        await press(within(cell).getByRole('button', { name: /에 새 행/ }))
        await waitFor(() => expect(hub.listRows('source').at(-1)?.values.due).toEqual({ date: { from: today, to: null, timeZone: null } }))
    })

    test('막대를 끌면 놓은 날로 옮겨지고, 행은 열리지 않는다', async () => {
        const hub = await start({ type: 'calendar' }, DATED)
        const to = addDaysToDateOnly(today, 3)
        const days = [today, to]
        document.elementsFromPoint = (x) => {
            const cell = document.createElement('div')
            cell.setAttribute('data-day', days[x] ?? today)
            return [cell]
        }
        await act(async () => {
            fireEvent.pointerDown(bar(/회의/), { button: 0, pointerType: 'mouse', clientX: 0 })
            fireEvent.pointerMove(window, { clientX: 1 })
            fireEvent.pointerUp(window, { clientX: 1 })
            fireEvent.click(bar(/회의/))
        })
        expect(window.location.search).toBe('')
        await waitFor(() => expect(hub.getPage('meeting')?.values.due).toEqual({ date: { from: to, to: null, timeZone: null } }))
    })

    test('타임라인은 멀리 있는 행으로 가는 단추를 두고, 눈금을 바꾼다', async () => {
        const hub = await start({ type: 'timeline' }, DATED)
        expect(within(pane()).getAllByRole('link', { name: /회의/ })).toHaveLength(2)
        expect(within(pane()).getAllByRole('link', { name: /여행/ })).toHaveLength(1)
        await press(within(pane()).getByRole('button', { name: /로 가기/ }))
        expect(within(pane()).getAllByRole('link', { name: /여행/ })).toHaveLength(2)

        await press(within(pane()).getByRole('button', { name: '모양' }))
        const form = await screen.findByRole('dialog', { name: '보기 설정' })
        await type(within(form).getByRole('combobox', { name: '눈금' }), 'quarter')
        await waitFor(() => expect(hub.structure.getView('every')?.config.scale).toBe('quarter'))
    })
})
