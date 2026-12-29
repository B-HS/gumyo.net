import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import * as sonner from 'sonner'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { SetLocaleContext } from '@shared/i18n/use-set-locale'
import memoKo from '@shared/memo/messages/ko.json'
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

const PAGES = [
    createMemoPage({ id: 'projects', kind: 'database', title: '프로젝트', position: 'a0' }),
    createMemoPage({ id: 'tasks', kind: 'database', title: '할 일', position: 'a1' }),
    createMemoPage({ id: 'web', title: '웹', parentId: 'projects', sourceId: 'project-rows', values: { todo: { relation: ['one'] } } }),
    createMemoPage({
        id: 'one',
        title: '표 화면',
        parentId: 'tasks',
        sourceId: 'task-rows',
        values: { cost: { number: 1000 }, of: { relation: ['web'] } },
    }),
    createMemoPage({ id: 'two', title: '알림', parentId: 'tasks', sourceId: 'task-rows', position: 'a1', values: { cost: { number: 500 } } }),
]
const SOURCES = [
    createMemoSource({
        id: 'project-rows',
        databaseId: 'projects',
        properties: [
            createMemoProperty('title', { id: 'name', name: '이름' }),
            createMemoProperty('relation', { id: 'todo', name: '일', config: { relation: { sourceId: 'task-rows' } } }),
            createMemoProperty('rollup', {
                id: 'sum',
                name: '비용 합',
                config: { rollup: { relationId: 'todo', propertyId: 'cost', function: 'sum' } },
            }),
            createMemoProperty('formula', { id: 'score', name: '점수', config: { formula: { expression: 'prop("sum") * 2' } } }),
        ],
    }),
    createMemoSource({
        id: 'task-rows',
        databaseId: 'tasks',
        properties: [
            createMemoProperty('title', { id: 'task-name', name: '이름' }),
            createMemoProperty('number', { id: 'cost', name: '비용' }),
            createMemoProperty('relation', { id: 'of', name: '프로젝트', mirrorOf: 'todo', config: { relation: { sourceId: 'project-rows' } } }),
        ],
    }),
]
const VIEWS = [
    createMemoView({ id: 'project-view', pageId: 'projects', sourceId: 'project-rows' }),
    createMemoView({ id: 'task-view', pageId: 'tasks', sourceId: 'task-rows' }),
]

const press = (element: HTMLElement) => act(async () => fireEvent.click(element))
const type = (element: HTMLElement, value: string) => act(async () => fireEvent.change(element, { target: { value } }))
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

const start = async (path: string) => {
    window.history.replaceState(null, '', path)
    const hub = setUpFakeMemoHub({ pages: PAGES, sources: SOURCES, views: VIEWS, madeValues: { web: { score: { formula: { number: 2000 } } } } })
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
    await waitFor(() => expect(table()).toBeDefined(), PATIENCE)
    return hub
}

const openNewProperty = async () => {
    await press(screen.getByRole('button', { name: '속성' }))
    await press(within(await screen.findByRole('dialog')).getByRole('button', { name: '속성 추가' }))
    return screen.findByRole('dialog', { name: '속성 추가' })
}

beforeEach(() => {
    window.innerWidth = WIDE_SCREEN_PX
    window.localStorage.clear()
})

afterEach(() => {
    cleanup()
    mock.restore()
})

describe('관계, 롤업, 수식', () => {
    test('관계의 칸에서 행을 고르면 양쪽에 이어지고, 롤업이 바로 바뀐다', async () => {
        const hub = await start('/app/p/projects')
        expect(cellOf('웹', '일').textContent).toBe('표 화면')
        expect(cellOf('웹', '비용 합').textContent).toBe('1000')

        await act(async () => fireEvent.doubleClick(cellOf('웹', '일')))
        await press(await screen.findByRole('option', { name: '알림' }))

        expect(cellOf('웹', '일').textContent).toBe('표 화면알림')
        expect(cellOf('웹', '비용 합').textContent).toBe('1500')
        await waitFor(() =>
            expect(hub.sent).toMatchObject([{ type: 'relation.change', pageId: 'web', values: { todo: { add: ['two'], remove: [] } } }]),
        )
        expect(hub.getPage('two')?.values.of).toEqual({ relation: ['web'] })
    })

    test('없는 이름은 저쪽에 새 행을 만들어 잇는다', async () => {
        const hub = await start('/app/p/projects')
        await act(async () => fireEvent.doubleClick(cellOf('웹', '일')))
        await type(await screen.findByRole('combobox', { name: '행 찾기' }), '캘린더')
        await press(screen.getByRole('option', { name: '"캘린더" 행 만들기' }))

        await waitFor(() => expect(hub.listRows('task-rows').map(({ title }) => title)).toContain('캘린더'))
        expect(cellOf('웹', '일').textContent).toBe('표 화면캘린더')
    })

    test('수식의 값은 hub 에서 받고, 값이 바뀌면 다시 받는다', async () => {
        const hub = await start('/app/p/projects')
        await waitFor(() => expect(cellOf('웹', '점수').textContent).toBe('2000'))

        hub.made.set('web', { score: { formula: { number: 3000 } } })
        await act(async () => fireEvent.doubleClick(cellOf('웹', '일')))
        await press(await screen.findByRole('option', { name: '알림' }))
        await waitFor(() => expect(cellOf('웹', '점수').textContent).toBe('3000'), PATIENCE)
    })

    test('롤업과 수식의 칸은 눌러도 고쳐지지 않는다', async () => {
        await start('/app/p/projects')
        await act(async () => fireEvent.doubleClick(cellOf('웹', '비용 합')))
        expect(screen.queryByRole('textbox', { name: '비용 합' })).toBeNull()
    })

    test('관계를 만들 때 저쪽에도 거꾸로 보이게 한다', async () => {
        const hub = await start('/app/p/tasks')
        const dialog = await openNewProperty()
        await type(within(dialog).getByRole('textbox', { name: '속성 이름' }), '먼저 할 일')
        await type(within(dialog).getByRole('combobox', { name: '종류' }), 'relation')
        expect(within(dialog).getByRole('button', { name: '속성 추가' }).hasAttribute('disabled')).toBe(true)
        await type(within(dialog).getByRole('combobox', { name: '이어질 데이터베이스' }), 'project-rows')
        await press(within(dialog).getByRole('switch', { name: '저쪽에도 보이기' }))
        await press(within(dialog).getByRole('button', { name: '속성 추가' }))

        await waitFor(() => expect(screen.queryAllByRole('dialog').length).toBe(0))
        expect(hub.structure.sources.get('task-rows')?.properties.at(-1)).toMatchObject({
            name: '먼저 할 일',
            type: 'relation',
            config: { relation: { sourceId: 'project-rows' } },
        })
        expect(hub.structure.sources.get('project-rows')?.properties.at(-1)).toMatchObject({ name: '할 일', type: 'relation' })
    })

    test('롤업은 관계, 속성, 방법을 차례로 고른다', async () => {
        const hub = await start('/app/p/projects')
        const dialog = await openNewProperty()
        await type(within(dialog).getByRole('textbox', { name: '속성 이름' }), '비용의 평균')
        await type(within(dialog).getByRole('combobox', { name: '종류' }), 'rollup')
        await type(within(dialog).getByRole('combobox', { name: '관계' }), 'todo')
        await type(within(dialog).getByRole('combobox', { name: '모을 속성' }), 'cost')
        await type(within(dialog).getByRole('combobox', { name: '모으는 방법' }), 'average')
        await press(within(dialog).getByRole('button', { name: '속성 추가' }))

        await waitFor(() => expect(cellOf('웹', '비용의 평균').textContent).toBe('1000'))
        expect(hub.structure.sources.get('project-rows')?.properties.at(-1)?.config).toEqual({
            rollup: { relationId: 'todo', propertyId: 'cost', function: 'average' },
        })
    })

    test('수식은 이름으로 보이고, 쓰는 동안 오류의 자리와 결과를 알린다', async () => {
        const hub = await start('/app/p/projects')
        const head = within(table()).getByRole('button', { name: /점수/ })
        await act(async () => fireEvent.keyDown(head, { key: 'Enter' }))
        await press(within(await screen.findByRole('menu')).getByRole('menuitem', { name: '속성 고치기' }))
        const dialog = await screen.findByRole('dialog', { name: '속성 고치기' })
        const field = within(dialog).getByRole<HTMLTextAreaElement>('textbox', { name: '수식' })
        expect(field.value).toBe('prop("비용 합") * 2')
        await waitFor(() => expect(within(dialog).getByText('결과(숫자): 42')).toBeDefined())

        await type(field, 'nothing')
        await waitFor(() => expect(within(dialog).getByText('1번째 글자: nothing 은 없는 함수입니다')).toBeDefined())
        await type(field, '')
        await press(within(dialog).getByRole('button', { name: 'round' }))
        await press(within(dialog).getByRole('button', { name: '비용 합' }))
        expect(field.value).toBe('round(prop("비용 합"))')

        await press(within(dialog).getByRole('button', { name: '저장' }))
        await waitFor(() =>
            expect(hub.structure.sources.get('project-rows')?.properties.at(-1)?.config.formula?.expression).toBe('round(prop("비용 합"))'),
        )
    })

    test('행의 페이지에서는 이어진 행이 링크다', async () => {
        await start('/app/p/projects?row=web')
        const properties = await screen.findByRole('region', { name: '속성' }, PATIENCE)
        expect(within(properties).getByRole('link', { name: '표 화면' }).getAttribute('href')).toBe('/app/p/one')
        expect(within(properties).getByText('1000')).toBeDefined()
        await press(within(properties).getByRole('button', { name: '일 고치기' }))
        expect(await screen.findByRole('option', { name: '알림' })).toBeDefined()
    })
})
