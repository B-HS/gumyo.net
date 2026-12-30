import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import * as sonner from 'sonner'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { SetLocaleContext } from '@shared/i18n/use-set-locale'
import memoKo from '@shared/memo/messages/ko.json'
import { toDateOnly } from '@shared/lib/date-only'
import { createMemoPage } from '@tests/support/create-memo-page'
import { createMemoProperty, createMemoSource, createMemoView } from '@tests/support/create-memo-source'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeMemoHub } from '@tests/support/fake-memo-hub'
import { mockMemoNavigation } from '@tests/support/memo-navigation'
import { mockNextIntl } from '@tests/support/next-intl'

const USER = { id: 'user-1', name: '김하늘', email: 'sky@example.com', role: 'admin' }
const WIDE_SCREEN_PX = 1440
const PATIENCE = { timeout: 10_000 }

mock.module('sonner', () => ({ ...sonner, toast: Object.assign(mock(), { success: mock(), error: mock() }) }))
mock.module('@entities/auth/auth-client', () => ({
    authClient: { signOut: mock(), getSession: async () => ({ data: { user: USER, permissions: {} }, error: null }) },
}))
mockMemoNavigation()
mockNextIntl(memoKo)

const { MemoApp } = await import('@widgets/memo/memo-app/memo-app.client')

const DAY = (offset: number) => {
    const date = new Date()
    date.setDate(date.getDate() + offset)
    return { date: { from: toDateOnly(date), to: null, timeZone: null } }
}
const PAGES = [
    createMemoPage({ id: 'tasks', kind: 'database', title: '할 일', position: 'a0' }),
    createMemoPage({
        id: 'web',
        title: '웹 만들기',
        parentId: 'tasks',
        sourceId: 'rows',
        position: 'a0',
        values: { parts: { relation: ['table'] }, cost: { number: 1 }, due: DAY(-1) },
    }),
    createMemoPage({
        id: 'server',
        title: '서버',
        parentId: 'tasks',
        sourceId: 'rows',
        position: 'a1',
        values: { cost: { number: 2 }, before: { relation: ['web'] }, due: DAY(2) },
    }),
    createMemoPage({
        id: 'table',
        title: '표 화면',
        parentId: 'tasks',
        sourceId: 'rows',
        position: 'a2',
        values: { parent: { relation: ['web'] }, cost: { number: 4 } },
    }),
]
const SELF = { relation: { sourceId: 'rows' } }
const PROPERTIES = [
    createMemoProperty('title', { id: 'name', name: '이름' }),
    createMemoProperty('number', { id: 'cost', name: '비용' }),
    createMemoProperty('date', { id: 'due', name: '기한' }),
    createMemoProperty('checkbox', { id: 'done', name: '끝' }),
    createMemoProperty('relation', { id: 'parent', name: '상위 항목', config: { ...SELF, isSingle: true } }),
    createMemoProperty('relation', { id: 'parts', name: '하위 항목', mirrorOf: 'parent', config: SELF }),
    createMemoProperty('relation', { id: 'before', name: '먼저 할 일', config: SELF }),
]
const SETTINGS = {
    layout: {},
    parentId: 'parent',
    dependencies: { relationId: 'before', dateId: 'due', shift: 'never' as const, skipsWeekends: false },
    tasks: { statusId: 'done', dateId: 'due' },
}
const VIEWS = [
    createMemoView({
        id: 'all',
        pageId: 'tasks',
        sourceId: 'rows',
        config: {
            properties: ['name', 'cost'].map((propertyId) => ({ propertyId, isVisible: true })),
            calculations: [{ propertyId: 'cost', function: 'sum' }],
        },
    }),
    createMemoView({ id: 'line', pageId: 'tasks', sourceId: 'rows', type: 'timeline', position: 'a1' }),
    createMemoView({ id: 'list', pageId: 'tasks', sourceId: 'rows', type: 'list', position: 'a2' }),
]

const press = (element: HTMLElement) => act(async () => fireEvent.click(element))
const database = () => screen.getByRole('region', { name: '데이터베이스', hidden: true })
const listTitles = () =>
    within(database())
        .getAllByRole('checkbox', { name: / 고르기$/, hidden: true })
        .map((box) => box.getAttribute('aria-label')?.replace(' 고르기', ''))
        .slice(1)

const start = async (path = '/app/p/tasks', settings: Partial<typeof SETTINGS> = SETTINGS) => {
    window.history.replaceState(null, '', path)
    const hub = setUpFakeMemoHub({
        pages: PAGES,
        sources: [createMemoSource({ id: 'rows', databaseId: 'tasks', settings: { layout: {}, ...settings }, properties: PROPERTIES })],
        views: VIEWS,
        bodies: {},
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
    await waitFor(() => expect(screen.getAllByText('할 일').length).toBeGreaterThan(0), PATIENCE)
    await waitFor(() => expect(screen.getAllByText('웹 만들기').length).toBeGreaterThan(0), PATIENCE)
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

const openRowMenu = async (name: string) => {
    await act(async () => fireEvent.contextMenu(screen.getAllByText(name).at(-1) ?? document.body))
    return screen.findByRole('menu')
}

describe('하위 항목', () => {
    test('표에서 접고 펴며, 합은 접은 것까지 센다', async () => {
        await start()
        const table = screen.getByRole('treegrid', { name: '표' })
        expect(listTitles()).toEqual(['웹 만들기', '표 화면', '서버'])
        expect(within(table).getByText('표 화면').closest('tr')?.getAttribute('aria-level')).toBe('2')

        await press(within(table).getByRole('button', { name: '웹 만들기의 하위 항목' }))
        expect(listTitles()).toEqual(['웹 만들기', '서버'])
        expect(within(table).getByRole('button', { name: /합/ }).textContent).toContain('7')

        const cell = within(table).getByText('웹 만들기').closest('td') ?? table
        await act(async () => fireEvent.keyDown(cell, { key: 'ArrowRight', altKey: true }))
        expect(listTitles()).toEqual(['웹 만들기', '표 화면', '서버'])
    })

    test('메뉴에서 더하고 뺀다', async () => {
        const hub = await start()
        await press(within(await openRowMenu('서버')).getByRole('menuitem', { name: '하위 항목 추가' }))
        await waitFor(() => expect(hub.listRows('rows')).toHaveLength(PAGES.length), PATIENCE)
        const added = hub.listRows('rows').find(({ title }) => title === '')
        expect(added?.values.parent).toEqual({ relation: ['server'] })

        await press(within(await openRowMenu('표 화면')).getByRole('menuitem', { name: '상위 항목에서 빼기' }))
        await waitFor(() => expect(hub.listRows('rows').find(({ id }) => id === 'table')?.values.parent).toBeUndefined(), PATIENCE)
    })

    test('리스트에서도 접는다', async () => {
        await start('/app/p/tasks?view=list')
        const list = screen.getByRole('list', { name: '리스트' })
        expect(within(list).getAllByRole('listitem')).toHaveLength(3)
        await press(within(list).getByRole('button', { name: '웹 만들기의 하위 항목' }))
        expect(within(list).getAllByRole('listitem')).toHaveLength(2)
    })

    test('새 속성을 만들어 켠다', async () => {
        const hub = await start('/app/p/tasks', { parentId: undefined, dependencies: undefined, tasks: undefined })
        await press(within(database()).getByRole('button', { name: '모양' }))
        await press(await screen.findByRole('button', { name: '관계, 할 일, 스프린트' }))
        const dialog = await screen.findByRole('dialog', { name: '관계, 할 일, 스프린트' })
        const choose = (label: string, value: string) =>
            act(async () => fireEvent.change(within(dialog).getByRole('combobox', { name: label }), { target: { value } }))
        await choose('하위 항목', 'new')
        await choose('먼저 끝나야 하는 행', 'before')
        await choose('날짜를 바꾸면', 'keep_gaps')
        await press(within(dialog).getByRole('switch', { name: '주말에 시작하지 않기' }))
        await choose('내 할 일', 'done')
        await choose('기한', 'due')
        await press(within(dialog).getByRole('button', { name: '저장' }))

        await waitFor(() => expect(hub.structure.sources.get('rows')?.settings.parentId).toBeDefined(), PATIENCE)
        const source = hub.structure.sources.get('rows')
        const added = source?.properties.find(({ id }) => id === source.settings.parentId)
        expect(added).toMatchObject({ name: '상위 항목 2', type: 'relation', config: { isSingle: true, relation: { sourceId: 'rows' } } })
        expect(source?.settings).toMatchObject({
            dependencies: { relationId: 'before', dateId: 'due', shift: 'keep_gaps', skipsWeekends: true },
            tasks: { statusId: 'done', dateId: 'due' },
        })
    })
})

describe('의존 관계', () => {
    test('타임라인에서 먼저 끝날 막대와 화살표로 잇는다', async () => {
        await start('/app/p/tasks?view=line')
        expect(document.querySelectorAll('[data-slot=dependency-arrows] g')).toHaveLength(1)
    })
})

describe('내 할 일', () => {
    test('끝내면 목록에서 빠지고 되돌릴 수 있다', async () => {
        const hub = await start('/app/tasks')
        const pane = screen.getByRole('region', { name: '내 할 일' })
        expect(
            within(pane)
                .getAllByRole('heading', { level: 3 })
                .map(({ textContent }) => textContent),
        ).toEqual(['지남', '다음 7일', '기한 없음'])
        await press(within(pane).getByRole('checkbox', { name: '웹 만들기 끝내기' }))
        expect(within(pane).queryAllByText('웹 만들기')).toHaveLength(0)
        await waitFor(() => expect(hub.listRows('rows').find(({ id }) => id === 'web')?.values.done).toEqual({ checkbox: true }), PATIENCE)
        expect(sonner.toast).toHaveBeenCalled()
        expect(within(pane).getByRole('link', { name: /서버/ }).getAttribute('href')).toBe('/app/p/server?in=tasks')
    })

    test('할 일로 정한 표가 없으면 사이드바에 없다', async () => {
        await start('/app/p/tasks', { tasks: undefined })
        expect(screen.queryAllByRole('link', { name: /내 할 일/ })).toHaveLength(0)
    })
})
