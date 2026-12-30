import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import * as sonner from 'sonner'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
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
const PATIENCE = { timeout: 10_000 }
const RELATED_COUNT = 130

mock.module('sonner', () => ({ ...sonner, toast: Object.assign(mock(), { success: mock(), error: mock() }) }))
mock.module('@entities/auth/auth-client', () => ({
    authClient: { signOut: mock(), getSession: async () => ({ data: { user: USER, permissions: {} }, error: null }) },
}))
mockMemoNavigation()
mockNextIntl(memoKo)

const { MemoApp } = await import('@widgets/memo/memo-app/memo-app.client')

const RELATED_IDS = Array.from({ length: 100 }, (_, index) => `related-${index}`)
const PAGES = [
    createMemoPage({ id: 'tasks', kind: 'database', title: '할 일', position: 'a0' }),
    createMemoPage({ id: 'home', kind: 'database', title: '집안일', position: 'a1' }),
    createMemoPage({
        id: 'one',
        title: '표 화면',
        parentId: 'tasks',
        sourceId: 'rows',
        values: { state: { status: 'doing' }, checked: { verification: { until: '2026-01-01', by: 'user-1', at: '2025-12-01T00:00:00.000Z' } } },
    }),
    createMemoPage({ id: 'two', title: '알림', position: 'a1', parentId: 'tasks', sourceId: 'rows', values: { parts: { relation: RELATED_IDS } } }),
    createMemoPage({ id: 'bug', title: '버그', parentId: 'tasks', sourceId: 'rows', isTemplate: true, values: { cost: { number: 300 } } }),
    ...RELATED_IDS.map((id, index) => createMemoPage({ id, title: `부품 ${index}`, parentId: 'tasks', sourceId: 'pieces', position: `a${index}` })),
]
const SOURCES = [
    createMemoSource({
        id: 'rows',
        databaseId: 'tasks',
        title: '일',
        settings: { layout: {}, defaultTemplateId: 'bug' },
        properties: [
            createMemoProperty('title', { id: 'name', name: '이름' }),
            createMemoProperty('status', {
                id: 'state',
                name: '상태',
                options: [
                    createMemoOption({ id: 'todo', name: '시작 전', group: 'todo' }),
                    createMemoOption({ id: 'doing', name: '진행 중', group: 'in_progress', position: 'a1' }),
                ],
            }),
            createMemoProperty('number', { id: 'cost', name: '비용' }),
            createMemoProperty('verification', { id: 'checked', name: '확인' }),
            createMemoProperty('formula', { id: 'score', name: '점수', config: { formula: { expression: '1' } } }),
            createMemoProperty('relation', { id: 'parts', name: '부품', config: { relation: { sourceId: 'pieces' } } }),
        ],
    }),
    createMemoSource({ id: 'pieces', databaseId: 'tasks', title: '부품', position: 'a1' }),
    createMemoSource({ id: 'chores', databaseId: 'home' }),
]
const VIEWS = [
    createMemoView({ id: 'all', pageId: 'tasks', sourceId: 'rows' }),
    createMemoView({
        id: 'grouped',
        pageId: 'tasks',
        sourceId: 'rows',
        name: '묶음',
        type: 'board',
        position: 'a1',
        config: { group: { propertyId: 'state', by: 'value', direction: 'asc' } },
    }),
    createMemoView({ id: 'home-view', pageId: 'home', sourceId: 'chores' }),
]

const press = (element: HTMLElement) => act(async () => fireEvent.click(element))
const type = (element: HTMLElement, value: string) => act(async () => fireEvent.change(element, { target: { value } }))
const openMenu = (element: HTMLElement) => act(async () => fireEvent.keyDown(element, { key: 'Enter' }))
const table = () => screen.getByRole('grid', { name: '표' })
const cellOf = (row: string, column: string) => {
    const index = within(table())
        .getAllByRole('columnheader')
        .findIndex((head) => head.textContent?.startsWith(column))
    const line = within(table())
        .getByRole('checkbox', { name: `${row} 고르기` })
        .closest('tr')
    return within(line ?? document.body).getAllByRole('gridcell')[index] ?? document.body
}

const start = async (path = '/app/p/tasks') => {
    window.history.replaceState(null, '', path)
    const hub = setUpFakeMemoHub({ pages: PAGES, sources: SOURCES, views: VIEWS, madeValues: { one: { score: { formula: { number: 7 } } } } })
    hub.related.set(
        'two/parts',
        Array.from({ length: RELATED_COUNT }, (_, index) => `부품 ${index}`),
    )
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
    await screen.findByRole('region', { name: '데이터베이스' }, PATIENCE)
    return hub
}

const startTable = async () => {
    const hub = await start()
    await waitFor(() => expect(table()).toBeDefined(), PATIENCE)
    return hub
}

const openProperty = async (name: string) => {
    const grid = await screen.findByRole('grid', { name: '표' }, PATIENCE)
    await openMenu(within(grid).getByRole('button', { name }))
    await press(within(await screen.findByRole('menu')).getByRole('menuitem', { name: '속성 고치기' }))
    return screen.findByRole('dialog', { name: '속성 고치기' })
}

beforeEach(() => {
    window.innerWidth = WIDE_SCREEN_PX
    window.localStorage.clear()
})

afterEach(() => {
    cleanup()
    mock.restore()
})

describe('기본값', () => {
    test('선택지에서 고르고, 새 선택지도 저장한 뒤에 기본값이 된다', async () => {
        const hub = await startTable()
        const dialog = await openProperty('상태')
        await type(within(dialog).getByRole('combobox', { name: '기본값' }), 'doing')
        await press(within(dialog).getByRole('button', { name: '저장' }))
        await waitFor(() => expect(screen.queryAllByRole('dialog').length).toBe(0))

        const property = hub.structure.sources.get('rows')?.properties.find(({ id }) => id === 'state')
        expect(property?.config).toEqual({ default: { status: 'doing' } })
    })

    test('숫자의 기본값을 비우면 없어진다', async () => {
        const hub = await startTable()
        const readConfig = () => hub.structure.sources.get('rows')?.properties.find(({ id }) => id === 'cost')?.config
        const dialog = await openProperty('비용')
        await type(within(dialog).getByRole('spinbutton', { name: '기본값' }), '12')
        await press(within(dialog).getByRole('button', { name: '저장' }))
        await waitFor(() => expect(readConfig()).toEqual({ default: { number: 12 } }))

        const again = await openProperty('비용')
        await type(within(again).getByRole('spinbutton', { name: '기본값' }), '')
        await press(within(again).getByRole('button', { name: '저장' }))
        await waitFor(() => expect(readConfig()).toEqual({}))
    })
})

describe('확인', () => {
    test('기한이 지나면 알리고, 다시 확인하면 그날부터 센다', async () => {
        const hub = await startTable()
        expect(cellOf('표 화면', '확인').textContent).toBe('2026.01.01에 기한 지남')

        await act(async () => fireEvent.doubleClick(cellOf('표 화면', '확인')))
        await press(await screen.findByRole('button', { name: '30일 동안 확인' }))
        const until = addDaysToDateOnly(toDateOnly(new Date()), 30)
        expect(cellOf('표 화면', '확인').textContent).toBe(`${until.replaceAll('-', '.')}까지 확인`)
        await waitFor(() => expect(hub.sent).toMatchObject([{ type: 'value.set', pageId: 'one', values: { checked: { verification: { until } } } }]))
    })

    test('확인을 푼다', async () => {
        const hub = await startTable()
        await act(async () => fireEvent.doubleClick(cellOf('표 화면', '확인')))
        await press(await screen.findByRole('button', { name: '확인 풀기' }))
        expect(cellOf('표 화면', '확인').textContent).toBe('')
        await waitFor(() => expect(hub.getPage('one')?.values.checked).toBeUndefined())
    })
})

describe('관계와 수식', () => {
    test('100개를 넘는 관계는 나머지를 받아 보인다', async () => {
        await start('/app/p/tasks?row=two')
        const properties = await screen.findByRole('region', { name: '속성' }, PATIENCE)
        expect(within(properties).getAllByRole('link', { name: /^부품/ })).toHaveLength(RELATED_IDS.length)

        await press(within(properties).getByRole('button', { name: '이어진 행 더 보기' }))
        await waitFor(() => expect(within(properties).getByRole('button', { name: '이어진 행 더 보기' }).hasAttribute('disabled')).toBe(false))
        await press(within(properties).getByRole('button', { name: '이어진 행 더 보기' }))
        await waitFor(() => expect(within(properties).getAllByRole('link', { name: /^부품/ })).toHaveLength(RELATED_COUNT), PATIENCE)
        expect(within(properties).queryByRole('button', { name: '이어진 행 더 보기' })).toBeNull()
    })

    test('연결이 끊긴 뒤에 연 행에도 마지막으로 받은 수식의 값이 보인다', async () => {
        const hub = await startTable()
        await waitFor(() => expect(cellOf('표 화면', '점수').textContent).toBe('7'), PATIENCE)
        hub.setOffline(true)
        await press(within(cellOf('표 화면', '이름')).getByRole('link'))
        const properties = await screen.findByRole('region', { name: '속성' }, PATIENCE)
        await waitFor(() => expect(within(properties).getByText('7')).toBeDefined(), PATIENCE)
    })
})

describe('기본 템플릿', () => {
    test('보드의 열에서 만든 행도 기본 템플릿으로 시작하고, 그 열의 값을 갖는다', async () => {
        const hub = await start('/app/p/tasks?view=grouped')
        await press(await screen.findByRole('button', { name: '진행 중에 새 행' }, PATIENCE))
        await waitFor(() => {
            const row = hub.listRows('rows').find(({ title, isTemplate }) => title === '버그' && !isTemplate)
            expect(row?.values).toEqual({ cost: { number: 300 }, state: { status: 'doing' } })
        }, PATIENCE)
        /** The row opens after it was made. The next test must not begin before that. */
        await screen.findByRole('region', { name: '속성' }, PATIENCE)
    })
})

describe('표 옮기기', () => {
    test('다른 데이터베이스를 골라 표를 행과 함께 옮긴다', async () => {
        const hub = await startTable()
        await openMenu(within(screen.getByRole('region', { name: '데이터베이스' })).getByRole('button', { name: '더 보기' }))
        await press(await screen.findByRole('menuitem', { name: memoKo.memo.database.sources }))
        await press(await screen.findByRole('button', { name: '부품 옮기기' }))
        const dialog = await screen.findByRole('dialog', { name: '부품 옮기기' })
        expect(within(dialog).queryByRole('button', { name: /할 일/ })).toBeNull()
        await press(within(dialog).getByRole('button', { name: /집안일/ }))

        await waitFor(() => expect(hub.structure.sources.get('pieces')?.databaseId).toBe('home'), PATIENCE)
        expect(await screen.findByRole('dialog', { name: memoKo.memo.database.sources })).toBeDefined()
        expect(screen.queryByRole('button', { name: '부품 옮기기' })).toBeNull()
    })
})
