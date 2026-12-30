import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import * as sonner from 'sonner'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { SetLocaleContext } from '@shared/i18n/use-set-locale'
import memoKo from '@shared/memo/messages/ko.json'
import { createMemoFolder, createMemoPage } from '@tests/support/create-memo-page'
import { createMemoOption, createMemoProperty, createMemoSource, createMemoView } from '@tests/support/create-memo-source'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeMemoHub } from '@tests/support/fake-memo-hub'
import { mockMemoNavigation } from '@tests/support/memo-navigation'
import { mockNextIntl } from '@tests/support/next-intl'

type ToastOptions = { action: { label: string; onClick: () => void } }

const USER = { id: 'user-1', name: '김하늘', email: 'sky@example.com', role: 'admin' }
const WIDE_SCREEN_PX = 1440

const showToast = Object.assign(mock<(message: string, options?: ToastOptions) => void>(), { success: mock(), error: mock() })

mock.module('sonner', () => ({ ...sonner, toast: showToast }))
mock.module('@entities/auth/auth-client', () => ({
    authClient: { signOut: mock(), getSession: async () => ({ data: { user: USER, permissions: {} }, error: null }) },
}))
mockMemoNavigation()
mockNextIntl(memoKo)

const { MemoApp } = await import('@widgets/memo/memo-app/memo-app.client')

const createRow = (id: string, title: string, position: string, values = {}) =>
    createMemoPage({ id, title, position, parentId: 'tasks', sourceId: 'source', values, snippet: `${title} 본문` })

const PAGES = [
    createMemoFolder({ id: 'notes', systemName: 'notes', title: '메모', position: 'a0' }),
    createMemoFolder({ id: 'work', title: '업무', position: 'a1' }),
    createMemoPage({ id: 'tasks', kind: 'database', title: '할 일', position: 'a2' }),
    createRow('table', '표 화면', 'a0', { status: { status: 'doing' }, cost: { number: 1200 } }),
    createRow('alarm', '알림', 'a1', { status: { status: 'todo' } }),
    createRow('backup', '백업', 'a2'),
    createMemoPage({ id: 'plan', title: '계획', parentId: 'work' }),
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
    createMemoProperty('number', { id: 'cost', name: '비용', config: { number: { unit: 'won', shape: 'number' } } }),
    createMemoProperty('checkbox', { id: 'shipped', name: '배포' }),
]
const SOURCES = [createMemoSource({ id: 'source', databaseId: 'tasks', properties: PROPERTIES })]
const VIEWS = [
    createMemoView({ id: 'every', pageId: 'tasks', sourceId: 'source', name: '모든 일' }),
    createMemoView({
        id: 'short',
        pageId: 'tasks',
        sourceId: 'source',
        position: 'a1',
        config: { properties: [{ propertyId: 'title', isVisible: true }] },
    }),
]

const press = (element: HTMLElement) => act(async () => fireEvent.click(element))
const type = (element: HTMLElement, value: string) => act(async () => fireEvent.change(element, { target: { value } }))
const pressKey = (key: string, init = {}) => act(async () => fireEvent.keyDown(document.activeElement ?? document.body, { key, ...init }))
const table = () => screen.getByRole('grid', { name: '표' })
const pane = () => screen.getByRole('region', { name: '데이터베이스' })
const rowOf = (name: string) =>
    within(table())
        .getByRole('checkbox', { name: `${name} 고르기` })
        .closest('tr') ?? document.body
const cellOf = (row: string, column: string) => {
    const index = within(table())
        .getAllByRole('columnheader')
        .findIndex((head) => head.textContent?.startsWith(column))
    return within(rowOf(row)).getAllByRole('gridcell')[index] ?? document.body
}
const point = (cell: HTMLElement, init = {}) =>
    act(async () => {
        fireEvent.pointerDown(cell, { button: 0, pointerType: 'mouse', ...init })
        fireEvent.pointerUp(window)
    })
const listTitles = () =>
    within(table())
        .getAllByRole('checkbox')
        .slice(1)
        .map((box) => box.getAttribute('aria-label')?.replace(' 고르기', ''))
const openMenu = async (button: HTMLElement) => {
    await act(async () => fireEvent.keyDown(button, { key: 'Enter' }))
    return screen.findByRole('menu')
}
const chooseItem = async (button: HTMLElement, name: string) => press(within(await openMenu(button)).getByRole('menuitem', { name }))

const start = async (path = '/app/p/tasks') => {
    window.history.replaceState(null, '', path)
    const hub = setUpFakeMemoHub({ pages: PAGES, sources: SOURCES, views: VIEWS })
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

const startTable = async (path?: string) => {
    const hub = await start(path)
    await waitFor(() => expect(table()).toBeDefined())
    return hub
}

beforeEach(() => {
    window.innerWidth = WIDE_SCREEN_PX
    window.localStorage.clear()
    showToast.mockClear()
    showToast.error.mockClear()
})

afterEach(() => {
    cleanup()
    mock.restore()
})

describe('표', () => {
    test('폴더 사이에 서 있고, 누르면 행과 값이 보인다', async () => {
        await start('/app')
        const place = await screen.findAllByRole('treeitem', { name: /할 일/ })
        await press(place[0] ?? document.body)

        expect(window.location.pathname).toBe('/app/p/tasks')
        expect(listTitles()).toEqual(['표 화면', '알림', '백업'])
        expect(cellOf('표 화면', '상태').textContent).toBe('진행 중')
        expect(cellOf('표 화면', '비용').textContent).toBe('₩1,200')
        expect(within(pane()).getByText('3행')).toBeDefined()
        expect(document.title).toBe('할 일 | Memo')
    })

    test('행은 모든 메모의 목록에 섞이지 않는다', async () => {
        await start('/app/all')
        const list = screen.getByRole('region', { name: '메모 목록' })

        expect(await within(list).findByRole('link', { name: /계획/ })).toBeDefined()
        expect(within(list).queryByRole('link', { name: /표 화면/ })).toBeNull()
    })

    test('화살표로 옮기고, 적으면 고치고, Enter 로 아래로 간다', async () => {
        const hub = await startTable()
        await point(cellOf('표 화면', '비용'))
        await pressKey('ArrowDown')
        expect(document.activeElement).toBe(cellOf('알림', '비용'))

        await pressKey('5')
        const field = within(table()).getByRole('textbox', { name: '비용' })
        expect(document.activeElement).toBe(field)
        await type(field, '5,000원')
        await pressKey('Escape')
        expect(cellOf('알림', '비용').textContent).toBe('')

        await pressKey('Enter')
        await type(within(table()).getByRole('textbox', { name: '비용' }), '5000')
        await pressKey('Enter')
        expect(cellOf('알림', '비용').textContent).toBe('₩5,000')
        expect(document.activeElement).toBe(cellOf('백업', '비용'))
        await waitFor(() => expect(hub.getPage('alarm')?.values.cost).toEqual({ number: 5000 }))
    })

    test('제목 칸을 고치면 행의 이름이 바뀐다', async () => {
        const hub = await startTable()
        await act(async () => fireEvent.doubleClick(cellOf('알림', '이름')))
        await type(within(table()).getByRole('textbox', { name: '이름' }), '알림 받기')
        await pressKey('Tab')

        expect(listTitles()).toContain('알림 받기')
        expect(document.activeElement).toBe(cellOf('알림 받기', '상태'))
        await waitFor(() => expect(hub.getPage('alarm')?.title).toBe('알림 받기'))
    })

    test('선택지를 고르고, 없는 것은 만들어 고른다', async () => {
        const hub = await startTable()
        await act(async () => fireEvent.doubleClick(cellOf('백업', '상태')))
        await press(await screen.findByRole('option', { name: /진행 중/ }))
        expect(cellOf('백업', '상태').textContent).toBe('진행 중')

        await act(async () => fireEvent.doubleClick(cellOf('백업', '상태')))
        await type(await screen.findByRole('combobox', { name: '선택지 찾기' }), '막힘')
        await press(screen.getByRole('option', { name: '"막힘" 만들기' }))
        await waitFor(() => expect(cellOf('백업', '상태').textContent).toBe('막힘'))
        const made = hub.structure.sources.get('source')?.properties[1]?.options.at(-1)
        expect(made).toMatchObject({ name: '막힘', group: 'todo' })
        await waitFor(() => expect(hub.getPage('backup')?.values.status).toEqual({ status: made?.id ?? '' }))
    })

    test('여러 칸을 골라 복사하고 붙여 넣고, 한꺼번에 되돌린다', async () => {
        const hub = await startTable()
        await point(cellOf('표 화면', '상태'))
        await point(cellOf('알림', '비용'), { shiftKey: true })
        expect(within(table()).getAllByRole('gridcell', { selected: true })).toHaveLength(4)

        const written = new Map<string, string>()
        const clipboardData = { setData: (kind: string, text: string) => written.set(kind, text), getData: () => '완료\t1\n진행 중\t2\n시작 전\t3' }
        await act(async () => fireEvent.copy(document.activeElement ?? document.body, { clipboardData }))
        expect(written.get('text/plain')).toBe('진행 중\t₩1,200\n시작 전\t')

        await act(async () => fireEvent.paste(document.activeElement ?? document.body, { clipboardData }))
        expect(cellOf('표 화면', '상태').textContent).toBe('진행 중')
        expect(['표 화면', '알림', '백업'].map((row) => cellOf(row, '비용').textContent)).toEqual(['₩1', '₩2', '₩3'])

        const [message, options] = showToast.mock.calls[0] ?? []
        expect(message).toBe('5칸을 바꿨습니다')
        await act(async () => options?.action.onClick())
        expect(['표 화면', '알림', '백업'].map((row) => cellOf(row, '비용').textContent)).toEqual(['₩1,200', '', ''])
        await waitFor(() => expect(hub.getPage('table')?.values.cost).toEqual({ number: 1200 }))
    })

    test('체크박스는 한 번에 바뀌고, 지우는 키는 고른 칸을 비운다', async () => {
        const hub = await startTable()
        await point(cellOf('표 화면', '배포'))
        await waitFor(() => expect(hub.getPage('table')?.values.shipped).toEqual({ checkbox: true }))

        await point(cellOf('표 화면', '비용'))
        await pressKey('Delete')
        await waitFor(() => expect(hub.getPage('table')?.values.cost).toBeUndefined())
    })

    test('새 행을 만들고, 고른 행을 휴지통으로 옮겼다가 되돌린다', async () => {
        const hub = await startTable()
        await press(within(table().parentElement ?? document.body).getByRole('button', { name: '새 행' }))
        await type(within(table()).getByRole('textbox', { name: '이름' }), '점검')
        await pressKey('Enter')
        expect(listTitles()).toEqual(['표 화면', '알림', '백업', '점검'])
        expect(cellOf('점검', '상태').textContent).toBe('시작 전')

        await press(screen.getByRole('checkbox', { name: '알림 고르기' }))
        await press(screen.getByRole('checkbox', { name: '백업 고르기' }))
        expect(within(pane()).getByText('2행 고름')).toBeDefined()
        await press(within(pane()).getByRole('button', { name: '지우기' }))
        expect(listTitles()).toEqual(['표 화면', '점검'])
        await waitFor(() => expect(hub.getPage('alarm')?.trashedAt).not.toBeNull())

        await act(async () => showToast.mock.calls.at(-1)?.[1]?.action.onClick())
        expect(listTitles()).toContain('알림')
    })
})

describe('속성', () => {
    test('열의 메뉴에서 옮기고 숨긴 것은 그 보기에만 남는다', async () => {
        const hub = await startTable()
        await chooseItem(within(table()).getByRole('button', { name: '비용' }), '앞으로 옮기기')
        const listHeads = () =>
            within(table())
                .getAllByRole('columnheader')
                .slice(1)
                .map((head) => head.textContent)
        expect(listHeads()).toEqual(['이름', '비용', '상태', '배포'])

        await chooseItem(within(table()).getByRole('button', { name: '배포' }), '이 보기에서 숨기기')
        expect(listHeads()).toEqual(['이름', '비용', '상태'])
        await waitFor(() =>
            expect(hub.structure.getView('every')?.config.properties?.map(({ isVisible }) => isVisible)).toEqual([true, true, true, false]),
        )
        expect(hub.structure.getView('short')?.config.properties).toHaveLength(1)
    })

    test('새 속성을 더하면 이 보기에 바로 보인다', async () => {
        const hub = await startTable('/app/p/tasks?view=short')
        await press(within(pane()).getByRole('button', { name: '속성' }))
        await press(await screen.findByRole('button', { name: '속성 추가' }))
        const dialog = await screen.findByRole('dialog', { name: '속성 추가' })
        await type(within(dialog).getByRole('textbox', { name: '속성 이름' }), '분야')
        await type(within(dialog).getByRole('combobox', { name: '종류' }), 'select')
        await press(within(dialog).getByRole('button', { name: '선택지 추가' }))
        await type(within(dialog).getByRole('textbox', { name: '선택지 이름' }), '웹')
        await press(within(dialog).getByRole('button', { name: '속성 추가' }))

        await waitFor(() => expect(within(table()).getByRole('button', { name: '분야' })).toBeDefined())
        expect(hub.structure.sources.get('source')?.properties.at(-1)).toMatchObject({ name: '분야', type: 'select', options: [{ name: '웹' }] })
    })

    test('종류를 바꾸기 전에 잃는 값을 알리고, 이름이 겹치면 그대로 둔다', async () => {
        const hub = await startTable()
        await chooseItem(within(table()).getByRole('button', { name: '비용' }), '속성 고치기')
        const dialog = await screen.findByRole('dialog', { name: '속성 고치기' })
        await type(within(dialog).getByRole('combobox', { name: '종류' }), 'date')
        expect(await within(dialog).findByText('값 1개 가운데 1개가 없어집니다.')).toBeDefined()

        await type(within(dialog).getByRole('textbox', { name: '속성 이름' }), '날짜')
        await press(within(dialog).getByRole('button', { name: '저장' }))
        await waitFor(() => expect(screen.queryAllByRole('dialog').length).toBe(0))
        expect(hub.calls.map(({ method, path }) => `${method} ${path}`).filter((call) => call.includes('/properties/'))).toEqual([
            'POST /api/memo/properties/cost/type',
            'PUT /api/memo/properties/cost/type',
            'PATCH /api/memo/properties/cost',
        ])
    })

    test('인터넷이 없으면 구조는 그대로고, 값은 고칠 수 있다', async () => {
        const hub = await startTable()
        hub.setOffline(true)
        await chooseItem(within(table()).getByRole('button', { name: '비용' }), '속성 지우기')
        await waitFor(() => expect(showToast.error.mock.calls[0]?.[0]).toBe('구조를 바꾸려면 인터넷에 연결되어 있어야 합니다.'))
        expect(within(table()).getByRole('button', { name: '비용' })).toBeDefined()

        await point(cellOf('백업', '배포'))
        expect(await within(pane()).findByText(/보내지 못한 변경 1개/)).toBeDefined()
    })
})

describe('보기', () => {
    test('탭을 누르면 다른 열이 보이고, 새 보기를 만들고 지운다', async () => {
        const hub = await startTable()
        const views = screen.getByRole('navigation', { name: '보기' })
        await press(within(views).getByRole('link', { name: '표' }))
        expect(window.location.search).toBe('?view=short')
        expect(within(table()).getAllByRole('columnheader')).toHaveLength(2)

        await chooseItem(within(views).getByRole('button', { name: '보기 추가' }), '리스트')
        await waitFor(() => expect(within(views).getAllByRole('link')).toHaveLength(3))
        await waitFor(() => expect(window.location.search).not.toBe('?view=short'))
        await chooseItem(within(views).getByRole('button', { name: '리스트 메뉴' }), '보기 지우기')
        await waitFor(() => expect(within(views).getAllByRole('link')).toHaveLength(2))
        expect(hub.structure.listChanges().views).toHaveLength(2)
    })
})

describe('행', () => {
    test('제목을 누르면 표 옆에 열리고, 속성을 거기서 고친다', async () => {
        const hub = await startTable()
        await press(within(table()).getByRole('link', { name: '표 화면' }))
        expect(window.location.search).toBe('?view=every&row=table')

        const body = await screen.findByRole('region', { name: '메모 본문' })
        const properties = within(body).getByRole('region', { name: '속성' })
        await press(within(properties).getByRole('button', { name: '비용 고치기' }))
        await type(within(properties).getByRole('textbox', { name: '비용' }), '900')
        await pressKey('Enter')
        expect(cellOf('표 화면', '비용').textContent).toBe('₩900')
        await waitFor(() => expect(hub.getPage('table')?.values.cost).toEqual({ number: 900 }))

        await press(within(body).getByRole('button', { name: '닫기' }))
        expect(screen.queryAllByRole('region', { name: '메모 본문' }).length).toBe(0)
        expect(table()).toBeDefined()
    })

    test('전체 화면으로 연 행은 데이터베이스로 돌아간다', async () => {
        await start('/app/p/table')
        const body = screen.getByRole('region', { name: '메모 본문' })
        await press(await within(body).findByRole('link', { name: '데이터베이스로' }))

        expect(window.location.pathname).toBe('/app/p/tasks')
        expect(listTitles()).toHaveLength(3)
    })
})

describe('만들기', () => {
    test('새 데이터베이스는 이름만 묻고, 표가 오면 바로 쓸 수 있다', async () => {
        const hub = await start('/app')
        await chooseItem((await screen.findAllByRole('button', { name: '새로 만들기' }))[0] ?? document.body, '새 데이터베이스')
        const dialog = await screen.findByRole('dialog', { name: '새 데이터베이스' })
        await type(within(dialog).getByRole('textbox', { name: '데이터베이스 이름' }), '읽을 책')
        await press(within(dialog).getByRole('button', { name: '만들기' }))

        await waitFor(() => expect(table()).toBeDefined())
        expect(document.title).toBe('읽을 책 | Memo')
        expect(hub.sent[0]).toMatchObject({ type: 'page.create', page: { kind: 'database', title: '읽을 책' } })
    })

    test('폴더를 바꾸면 그 메모가 행이 된다', async () => {
        const hub = await start('/app')
        const folder = await screen.findAllByRole('treeitem', { name: /업무/ })
        await act(async () => fireEvent.contextMenu(folder[0] ?? document.body))
        await press(within(await screen.findByRole('menu')).getByRole('menuitem', { name: '데이터베이스로 바꾸기' }))
        await press(within(await screen.findByRole('alertdialog')).getByRole('button', { name: '바꾸기' }))

        await waitFor(() => expect(listTitles()).toEqual(['계획']))
        expect(hub.getPage('plan')?.sourceId).toBe('work-source')
    })

    test('구조를 잠그면 값만 고칠 수 있다', async () => {
        const hub = await startTable()
        await chooseItem(within(pane()).getByRole('button', { name: '더 보기' }), '구조 잠그기')

        expect(within(pane()).queryByRole('button', { name: '속성' })).toBeNull()
        expect(within(table()).queryByRole('button', { name: /비용/ })).toBeNull()
        await point(cellOf('백업', '배포'))
        await waitFor(() => expect(hub.getPage('backup')?.values.shipped).toEqual({ checkbox: true }))
        await press(within(pane()).getByRole('button', { name: '구조 잠금 풀기' }))
        expect(within(pane()).getByRole('button', { name: '속성' })).toBeDefined()
    })
})
