import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import * as sonner from 'sonner'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import type { MemoSource } from '@entities/memo/database/database.schema'
import { SetLocaleContext } from '@shared/i18n/use-set-locale'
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

mock.module('sonner', () => ({ ...sonner, toast: Object.assign(mock(), { success: mock(), error: mock() }) }))
mock.module('@entities/auth/auth-client', () => ({
    authClient: { signOut: mock(), getSession: async () => ({ data: { user: USER, permissions: {} }, error: null }) },
}))
mockMemoNavigation()
mockNextIntl(memoKo)

const { MemoApp } = await import('@widgets/memo/memo-app/memo-app.client')

const OPTIONS = [
    createMemoOption({ id: 'todo', name: '할 일', group: 'todo', position: 'a0' }),
    createMemoOption({ id: 'doing', name: '진행 중', group: 'in_progress', position: 'a1' }),
    createMemoOption({ id: 'done', name: '완료', group: 'complete', position: 'a2' }),
]
const SETTINGS: MemoSource['settings'] = { layout: {}, sprints: { relationId: 'sprint', dateId: 'period', statusId: 'state' } }

const createTask = (id: string, title: string, state: string, sprintId: string | null) =>
    createMemoPage({
        id,
        title,
        parentId: 'work',
        sourceId: 'rows',
        values: { progress: { status: state }, ...(sprintId === null ? {} : { sprint: { relation: [sprintId] } }) },
    })
const createSprint = (id: string, title: string, from: string, to: string, state: string) =>
    createMemoPage({
        id,
        title,
        parentId: 'work',
        sourceId: 'sprints',
        values: { period: { date: { from, to, timeZone: null } }, state: { status: state } },
    })

const SOURCES = (settings: MemoSource['settings']) => [
    createMemoSource({
        id: 'rows',
        databaseId: 'work',
        settings,
        properties: [
            createMemoProperty('title', { id: 'name', name: '이름' }),
            createMemoProperty('status', { id: 'progress', name: '진행', options: OPTIONS }),
            createMemoProperty('number', { id: 'cost', name: '비용' }),
            createMemoProperty('relation', { id: 'sprint', name: '스프린트', config: { isSingle: true, relation: { sourceId: 'sprints' } } }),
        ],
    }),
    createMemoSource({
        id: 'sprints',
        databaseId: 'work',
        title: '스프린트',
        position: 'a1',
        properties: [
            createMemoProperty('title', { id: 'sprint-name', name: '이름' }),
            createMemoProperty('date', { id: 'period', name: '기간' }),
            createMemoProperty('status', { id: 'state', name: '상태', options: OPTIONS }),
        ],
    }),
]
const CURRENT = createSprint('second', '스프린트 2', '2026-12-21', '2027-01-03', 'doing')
const NEXT = createSprint('third', '스프린트 3', '2027-01-04', '2027-01-17', 'todo')
const TASKS = [createTask('a', '표 화면', 'done', 'second'), createTask('b', '검색', 'doing', 'second'), createTask('c', '알림', 'todo', null)]

const press = (element: HTMLElement) => act(async () => fireEvent.click(element))
const database = () => screen.getByRole('region', { name: '데이터베이스', hidden: true })
const bar = () => within(database()).getByRole('region', { name: '스프린트' })
const listTitles = () =>
    within(database())
        .getAllByRole('checkbox', { name: / 고르기$/, hidden: true })
        .map((box) => box.getAttribute('aria-label')?.replace(' 고르기', ''))
        .slice(1)

const start = async ({ sprints = [CURRENT, NEXT], settings = SETTINGS, path = '/app/p/work' } = {}) => {
    window.history.replaceState(null, '', path)
    const hub = setUpFakeMemoHub({
        pages: [createMemoPage({ id: 'work', kind: 'database', title: '작업' }), ...TASKS, ...sprints],
        sources: SOURCES(settings),
        views: [createMemoView({ id: 'all', pageId: 'work', sourceId: 'rows' })],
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
    await waitFor(() => expect(screen.getAllByText('검색').length).toBeGreaterThan(0), PATIENCE)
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

describe('스프린트', () => {
    test('지금 하는 것의 기간과 진행을 보이고, 그 일만 가려 본다', async () => {
        await start()
        expect(bar().textContent).toContain('스프린트 2')
        expect(bar().textContent).toContain('2026.12.21 – 2027.01.03')
        expect(within(bar()).getByRole('progressbar', { name: '끝낸 일' }).getAttribute('aria-valuenow')).toBe('1')
        expect(listTitles()).toEqual(['표 화면', '검색', '알림'])
        await press(within(bar()).getByRole('radio', { name: '현재' }))
        expect(listTitles()).toEqual(['표 화면', '검색'])
        await press(within(bar()).getByRole('radio', { name: '백로그' }))
        expect(listTitles()).toEqual(['알림'])
        expect(within(bar()).getByRole('radio', { name: '지난' }).hasAttribute('disabled')).toBe(true)
    })

    test('끝내면 남은 일이 다음으로 가고 다음이 시작된다', async () => {
        const hub = await start()
        await press(within(bar()).getByRole('button', { name: '끝내기' }))
        const dialog = await screen.findByRole('dialog', { name: '스프린트 2 끝내기' })
        expect(dialog.textContent).toContain('끝낸 일 1개, 남은 일 1개')
        await press(within(dialog).getByRole('button', { name: '끝내기' }))
        await waitFor(() => expect(hub.getPage('second')?.values.state).toEqual({ status: 'done' }), PATIENCE)
        await waitFor(() => expect(hub.getPage('b')?.values.sprint).toEqual({ relation: ['third'] }), PATIENCE)
        expect(hub.getPage('third')?.values.state).toEqual({ status: 'doing' })
        expect(hub.getPage('a')?.values.sprint).toEqual({ relation: ['second'] })
        await waitFor(() => expect(bar().textContent).toContain('스프린트 3'), PATIENCE)
    })

    test('다음이 없으면 같은 길이로 만들어 옮긴다', async () => {
        const hub = await start({ sprints: [CURRENT] })
        await press(within(bar()).getByRole('button', { name: '끝내기' }))
        const dialog = await screen.findByRole('dialog', { name: '스프린트 2 끝내기' })
        await press(within(dialog).getByRole('button', { name: '끝내기' }))
        await waitFor(() => expect(hub.listRows('sprints')).toHaveLength(2), PATIENCE)
        const [made] = hub.listRows('sprints').filter(({ id }) => id !== 'second')
        expect(made).toMatchObject({
            title: '스프린트 3',
            values: { period: { date: { from: '2027-01-04', to: '2027-01-17' } }, state: { status: 'doing' } },
        })
        await waitFor(() => expect(hub.getPage('b')?.values.sprint).toEqual({ relation: [made?.id ?? ''] }), PATIENCE)
    })

    test('표를 새로 만들어 켜고 첫 스프린트를 시작한다', async () => {
        const hub = await start({ sprints: [], settings: { layout: {} } })
        expect(within(database()).queryByRole('region', { name: '스프린트' })).toBeNull()
        await press(within(database()).getByRole('button', { name: '모양' }))
        await press(await screen.findByRole('button', { name: '관계, 할 일, 스프린트' }))
        const dialog = await screen.findByRole('dialog', { name: '관계, 할 일, 스프린트' })
        await act(async () => fireEvent.change(within(dialog).getByRole('combobox', { name: '스프린트' }), { target: { value: 'new' } }))
        await press(within(dialog).getByRole('button', { name: '저장' }))
        await waitFor(() => expect(hub.structure.sources.get('rows')?.settings.sprints).toBeDefined(), PATIENCE)
        const tasks = hub.structure.sources.get('rows')
        const relation = tasks?.properties.find(({ id }) => id === tasks.settings.sprints?.relationId)
        expect(relation).toMatchObject({ name: '스프린트 2', type: 'relation', config: { isSingle: true } })

        await waitFor(() => expect(screen.queryByRole('dialog', { name: '관계, 할 일, 스프린트' }) === null).toBe(true), PATIENCE)
        await waitFor(() => expect(bar().textContent).toContain('진행 중인 스프린트가 없습니다'), PATIENCE)
        await press(within(bar()).getByRole('button', { name: '새 스프린트' }))
        const form = await screen.findByRole('dialog', { name: '새 스프린트' })
        await act(async () => fireEvent.change(within(form).getByRole('combobox', { name: '길이' }), { target: { value: '3' } }))
        await press(within(form).getByRole('button', { name: '만들기' }))
        await waitFor(() => expect(screen.queryByRole('dialog', { name: '새 스프린트' }) === null).toBe(true), PATIENCE)
        await waitFor(() => expect(bar().textContent).toContain('스프린트 1'), PATIENCE)
        expect(within(bar()).getByRole('button', { name: '끝내기' })).toBeDefined()
    })
})

describe('행 페이지의 배치', () => {
    test('고른 속성은 제목 아래에 크게, 나머지는 본문 옆에 보인다', async () => {
        const hub = await start({ path: '/app/p/b' })
        const properties = () => screen.getByRole('region', { name: '속성' })
        await waitFor(() => expect(within(properties()).getByText('진행')).toBeDefined(), PATIENCE)
        await press(within(properties()).getByRole('button', { name: '배치' }))
        const dialog = await screen.findByRole('dialog', { name: '행 페이지의 배치' })
        await press(within(dialog).getByRole('checkbox', { name: '진행' }))
        await act(async () => fireEvent.change(within(dialog).getByRole('combobox', { name: '나머지 속성의 자리' }), { target: { value: 'side' } }))
        await press(within(dialog).getByRole('button', { name: '저장' }))
        await waitFor(
            () => expect(hub.structure.sources.get('rows')?.settings).toEqual({ ...SETTINGS, page: { pinned: ['progress'], place: 'side' } }),
            PATIENCE,
        )
        await waitFor(() => expect(within(properties()).queryByText('진행') === null).toBe(true), PATIENCE)
        const pinned = document.querySelector<HTMLElement>('[data-slot=pinned-properties]') ?? document.body
        expect(within(pinned).getByRole('button', { name: '진행 고치기' }).textContent).toBe('진행 중')
        expect(within(properties()).getByText('비용')).toBeDefined()
    })
})
