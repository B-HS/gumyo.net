import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import type { MemoDashboard, MemoView } from '@entities/memo/database/database.schema'
import { SetLocaleContext } from '@shared/i18n/use-set-locale'
import memoKo from '@shared/memo/messages/ko.json'
import { createMemoFolder, createMemoPage } from '@tests/support/create-memo-page'
import { createMemoOption, createMemoProperty, createMemoSource, createMemoView } from '@tests/support/create-memo-source'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeMemoHub } from '@tests/support/fake-memo-hub'
import { mockMemoNavigation } from '@tests/support/memo-navigation'
import { mockNextIntl } from '@tests/support/next-intl'

const PATIENCE = { timeout: 10_000 }
const USER = { id: 'user-1', name: '김하늘', email: 'sky@example.com', role: 'admin' }

mock.module('@entities/auth/auth-client', () => ({
    authClient: { signOut: mock(), getSession: async () => ({ data: { user: USER, permissions: {} }, error: null }) },
}))
mockMemoNavigation()
mockNextIntl(memoKo)

const { MemoApp } = await import('@widgets/memo/memo-app/memo-app.client')

const PROPERTIES = [
    createMemoProperty('title', { id: 'name', name: '이름' }),
    createMemoProperty('select', {
        id: 'kind',
        name: '분류',
        options: [createMemoOption({ id: 'food', name: '식비' }), createMemoOption({ id: 'ride', name: '교통', position: 'a1' })],
    }),
    createMemoProperty('checkbox', { id: 'card', name: '카드' }),
    createMemoProperty('number', { id: 'cost', name: '금액', config: { number: { unit: 'won', shape: 'number' } } }),
]
const createSpent = (id: string, title: string, kind: string, cost: number, isCard: boolean) =>
    createMemoPage({
        id,
        title,
        parentId: 'money',
        sourceId: 'rows',
        position: id,
        values: { kind: { select: kind }, cost: { number: cost }, ...(isCard ? { card: { checkbox: true } } : {}) },
    })
const press = (element: HTMLElement) => act(async () => fireEvent.click(element))
const openMenu = (element: HTMLElement) => act(async () => fireEvent.keyDown(element, { key: 'Enter' }))
const findWidget = (name: string) => screen.findByRole('region', { name }, PATIENCE)
const getWidget = (name: string) => screen.getByRole('region', { name })
const chooseItem = async (widget: string, name: string) => {
    await openMenu(within(getWidget(widget)).getByRole('button', { name: `${widget} 메뉴` }))
    await press(await screen.findByRole('menuitem', { name }))
}
const listWidgets = () => [...document.querySelectorAll('[data-slot=dashboard-widget]')].map((widget) => widget.getAttribute('aria-label'))

const WIDGETS = [
    createMemoView({ id: 'list', pageId: 'money', sourceId: 'rows', blockId: 'board', name: '모든 지출', type: 'list' }),
    createMemoView({
        id: 'chart',
        pageId: 'money',
        sourceId: 'rows',
        blockId: 'board',
        name: '분류마다',
        type: 'chart',
        position: 'a1',
        config: { group: { propertyId: 'kind', by: 'value', direction: 'asc' } },
    }),
]
const ROWS: MemoDashboard['rows'] = [
    {
        height: 'medium',
        widgets: [
            { viewId: 'list', width: 6 },
            { viewId: 'chart', width: 6 },
        ],
    },
]

const start = async (dashboard: MemoDashboard = { rows: ROWS, filters: [] }, widgets: readonly MemoView[] = WIDGETS, isLocked = false) => {
    const path = '/app/p/money?view=board'
    window.history.replaceState(null, '', path)
    const hub = setUpFakeMemoHub({
        pages: [
            createMemoFolder({ id: 'notes', systemName: 'notes', title: '메모', position: 'a0' }),
            createMemoPage({ id: 'money', kind: 'database', title: '가계부', parentId: 'notes', isReadOnly: isLocked }),
            createSpent('a', '점심', 'food', 9000, true),
            createSpent('b', '장보기', 'food', 31000, false),
            createSpent('c', '기차표', 'ride', 20000, true),
        ],
        sources: [createMemoSource({ id: 'rows', databaseId: 'money', properties: PROPERTIES })],
        views: [
            createMemoView({ id: 'table', pageId: 'money', sourceId: 'rows', name: '표 보기' }),
            createMemoView({
                id: 'board',
                pageId: 'money',
                sourceId: null,
                name: '한눈에',
                type: 'dashboard',
                position: 'a1',
                config: { dashboard },
            }),
            ...widgets,
        ],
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
    const readSaved = () => hub.structure.getView('board')?.config.dashboard
    return { hub, readSaved }
}

beforeEach(() => {
    window.innerWidth = 1440
})

afterEach(() => {
    cleanup()
    mock.restore()
    window.localStorage.clear()
})

describe('대시보드', () => {
    test('여러 보기를 한 화면에 두고, 행을 누르면 대시보드 옆에 열린다', async () => {
        await start()
        const list = await findWidget('모든 지출')
        expect(listWidgets()).toEqual(['모든 지출', '분류마다'])
        expect(await within(getWidget('분류마다')).findByRole('button', { name: '식비 2' }, PATIENCE)).toBeDefined()
        await press(within(list).getByRole('link', { name: /기차표/ }))
        expect(window.location.search).toBe('?view=board&row=c')
        expect(listWidgets()).toHaveLength(2)
    })

    test('함께 쓰는 조건은 모든 칸에 들고, 지우면 다시 다 나온다', async () => {
        const filters = [{ sourceId: 'rows', filter: { match: 'all' as const, conditions: [{ propertyId: 'card', operator: 'is', value: true }] } }]
        const { readSaved } = await start({ rows: ROWS, filters })
        const list = await findWidget('모든 지출')
        expect(within(list).queryByRole('link', { name: /장보기/ })).toBeNull()
        expect(await within(getWidget('분류마다')).findByRole('button', { name: '식비 1' }, PATIENCE)).toBeDefined()

        await press(screen.getByRole('button', { name: /카드.* 빼기/ }))
        expect(within(list).getByRole('link', { name: /장보기/ })).toBeDefined()
        expect(within(getWidget('분류마다')).getByRole('button', { name: '식비 2' })).toBeDefined()
        await waitFor(() => expect(readSaved()?.filters).toEqual([]))
        expect(readSaved()?.rows).toEqual(ROWS)
    })

    test('자리와 크기를 바꾼다. 자리가 모자라면 다음 줄로 간다', async () => {
        const { readSaved } = await start()
        await findWidget('모든 지출')
        await chooseItem('모든 지출', '뒤로 옮기기')
        expect(listWidgets()).toEqual(['분류마다', '모든 지출'])

        await press(within(getWidget('분류마다')).getByRole('button', { name: '분류마다에 보일 것 고르기' }))
        await press(within(getWidget('분류마다')).getByRole('button', { name: '크기' }))
        await act(async () => fireEvent.change(screen.getByRole('combobox', { name: '폭' }), { target: { value: '8' } }))
        await act(async () => fireEvent.change(screen.getByRole('combobox', { name: '줄의 높이' }), { target: { value: 'large' } }))
        await waitFor(() =>
            expect(readSaved()?.rows).toEqual([
                { height: 'large', widgets: [{ viewId: 'chart', width: 8 }] },
                { height: 'medium', widgets: [{ viewId: 'list', width: 6 }] },
            ]),
        )
    })

    test('옆을 끌면 한 칸씩 넓어지고, 놓을 때 한 번만 저장한다', async () => {
        const { readSaved } = await start({ rows: [{ height: 'medium', widgets: [{ viewId: 'list', width: 6 }] }], filters: [] }, WIDGETS.slice(0, 1))
        const widget = await findWidget('모든 지출')
        const row = widget.closest<HTMLElement>('[data-slot=dashboard-row]')
        const edge = widget.querySelector<HTMLElement>('[data-slot=widget-edge]')
        if (row === null || edge === null) throw new Error('No edge to pull')
        row.getBoundingClientRect = () => new DOMRect(0, 0, 1200, 400)
        edge.setPointerCapture = () => undefined
        await act(async () => fireEvent.pointerDown(edge, { pointerId: 1, button: 0, clientX: 600 }))
        await act(async () => fireEvent.pointerMove(edge, { pointerId: 1, clientX: 820 }))
        expect(widget.className).toContain('md:col-span-8')
        expect(readSaved()?.rows[0]?.widgets[0]?.width).toBe(6)
        await act(async () => fireEvent.pointerMove(edge, { pointerId: 1, clientX: 0 }))
        expect(widget.className).toContain('md:col-span-3')
        await act(async () => fireEvent.pointerUp(edge, { pointerId: 1 }))
        await waitFor(() => expect(readSaved()?.rows[0]?.widgets).toEqual([{ viewId: 'list', width: 3 }]))
    })

    test('칸을 더하고 지운다', async () => {
        const { hub } = await start({ rows: [], filters: [] }, [])
        expect(await screen.findByText('아직 비어 있습니다', {}, PATIENCE)).toBeDefined()
        await press(screen.getAllByRole('button', { name: '칸 더하기' })[0] ?? document.body)
        const dialog = await screen.findByRole('dialog', { name: '칸 더하기' })
        await act(async () => fireEvent.change(within(dialog).getByRole('textbox', { name: '이름' }), { target: { value: '카드로 쓴 것' } }))
        await press(within(dialog).getByRole('radio', { name: '리스트' }))
        await press(within(dialog).getByRole('button', { name: '더하기' }))

        const added = await findWidget('카드로 쓴 것')
        expect(within(added).getAllByRole('link')).toHaveLength(3)
        const saved = [...hub.structure.listChanges().views].find(({ name }) => name === '카드로 쓴 것')
        expect(saved).toMatchObject({ pageId: 'money', sourceId: 'rows', blockId: 'board', type: 'list' })

        await chooseItem('카드로 쓴 것', '칸 지우기')
        await waitFor(() => expect(listWidgets()).toEqual([]))
    })

    test('탭에서 새로 만들고, 잠긴 데이터베이스에서는 보기만 한다', async () => {
        const { hub } = await start()
        await findWidget('모든 지출')
        await openMenu(screen.getByRole('button', { name: '보기 추가' }))
        await press(await screen.findByRole('menuitem', { name: '대시보드' }))
        expect(await screen.findByText('아직 비어 있습니다', {}, PATIENCE)).toBeDefined()
        expect([...hub.structure.listChanges().views].filter(({ type, sourceId }) => type === 'dashboard' && sourceId === null)).toHaveLength(2)
        cleanup()

        await start(undefined, undefined, true)
        await findWidget('모든 지출')
        expect(screen.queryByRole('button', { name: '칸 더하기' })).toBeNull()
        expect(within(getWidget('모든 지출')).queryByRole('button', { name: '모든 지출 옮기기' })).toBeNull()
    })
})
