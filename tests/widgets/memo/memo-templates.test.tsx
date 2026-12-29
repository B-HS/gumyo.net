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
    createMemoPage({ id: 'tasks', kind: 'database', title: '할 일', position: 'a0' }),
    createMemoPage({ id: 'one', title: '표 화면', parentId: 'tasks', sourceId: 'rows', values: { cost: { number: 1000 } } }),
    createMemoPage({ id: 'bug', title: '버그', parentId: 'tasks', sourceId: 'rows', isTemplate: true, values: { cost: { number: 300 } } }),
]
const SOURCES = [
    createMemoSource({
        id: 'rows',
        databaseId: 'tasks',
        settings: { layout: {}, parentId: 'kept' },
        properties: [
            createMemoProperty('title', { id: 'name', name: '이름' }),
            createMemoProperty('number', { id: 'cost', name: '비용' }),
            createMemoProperty('date', { id: 'due', name: '기한' }),
        ],
    }),
]
const VIEWS = [createMemoView({ id: 'all', pageId: 'tasks', sourceId: 'rows' })]

const press = (element: HTMLElement) => act(async () => fireEvent.click(element))
const openMenu = (element: HTMLElement) => act(async () => fireEvent.keyDown(element, { key: 'Enter' }))
const database = () => screen.getByRole('region', { name: '데이터베이스', hidden: true })
const listTitles = () =>
    within(database())
        .getAllByRole('checkbox', { name: / 고르기$/, hidden: true })
        .map((box) => box.getAttribute('aria-label')?.replace(' 고르기', ''))
        .slice(1)

const start = async (path = '/app/p/tasks') => {
    window.history.replaceState(null, '', path)
    const hub = setUpFakeMemoHub({ pages: PAGES, sources: SOURCES, views: VIEWS, bodies: {} })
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
    await waitFor(() => expect(screen.getByRole('grid', { name: '표' })).toBeDefined(), PATIENCE)
    return hub
}

const chooseInTemplates = async (name: string) => {
    await openMenu(within(database()).getByRole('button', { name: '템플릿' }))
    await press(await screen.findByRole('menuitem', { name }))
}

beforeEach(() => {
    window.innerWidth = WIDE_SCREEN_PX
    window.localStorage.clear()
})

afterEach(() => {
    cleanup()
    mock.restore()
})

describe('템플릿', () => {
    test('표에는 보이지 않고, 골라서 만든 행은 그 내용으로 시작한다', async () => {
        const hub = await start()
        expect(listTitles()).toEqual(['표 화면'])

        await chooseInTemplates('버그')
        await waitFor(() => expect(listTitles()).toEqual(['표 화면', '버그']), PATIENCE)
        const row = hub.listRows('rows').find(({ title, isTemplate }) => title === '버그' && !isTemplate)
        expect(row?.values).toEqual({ cost: { number: 300 } })
        await waitFor(() => expect(new URLSearchParams(window.location.search).get('row')).toBe(row?.id ?? ''))
    })

    test('기본으로 정하면 새 행 단추가 그것으로 만든다', async () => {
        const hub = await start()
        await chooseInTemplates('템플릿 고치기')
        const dialog = await screen.findByRole('dialog', { name: '템플릿' })
        await press(within(dialog).getByRole('button', { name: '버그 기본으로 쓰기' }))
        await waitFor(() => expect(hub.structure.sources.get('rows')?.settings).toEqual({ layout: {}, parentId: 'kept', defaultTemplateId: 'bug' }))
        await act(async () => fireEvent.keyDown(dialog, { key: 'Escape' }))

        await press(within(database()).getAllByRole('button', { name: '새 행' }).at(-1)!)
        await waitFor(() => expect(listTitles()).toEqual(['표 화면', '버그']), PATIENCE)
    })

    test('새 템플릿은 옆에서 열리고, 만드는 날을 정한다', async () => {
        const hub = await start()
        await chooseInTemplates('템플릿 고치기')
        await press(within(await screen.findByRole('dialog', { name: '템플릿' })).getByRole('button', { name: '새 템플릿' }))
        const pane = await screen.findByRole('region', { name: '메모 본문' })
        expect(within(pane).getByText('템플릿을 고치는 중입니다. 이 템플릿으로 만든 행은 이 내용으로 시작합니다.')).toBeDefined()

        await openMenu(within(pane).getByRole('button', { name: '기한: 만들 때 정하기' }))
        await press(await screen.findByRole('menuitemradio', { name: '만드는 날' }))
        await waitFor(() => expect(within(pane).getByRole('button', { name: '기한 고치기' }).textContent).toBe('만드는 날'))
        const findTemplate = () => hub.listRows('rows').find(({ id, isTemplate }) => isTemplate && id !== 'bug')
        await waitFor(() => expect(findTemplate()).toBeDefined(), PATIENCE)
        expect(hub.structure.sources.get('rows')?.settings.templates).toEqual({ [findTemplate()?.id ?? '']: { due: 'today' } })
        expect(listTitles()).toEqual(['표 화면'])
    })

    test('연결이 없으면 알리고 빈 행을 권한다', async () => {
        const hub = await start()
        hub.setOffline(true)
        await chooseInTemplates('버그')
        await waitFor(() => expect(sonner.toast.error).toHaveBeenCalled(), PATIENCE)
        expect(listTitles()).toEqual(['표 화면'])
    })
})

describe('CSV', () => {
    const openCsv = async () => {
        await openMenu(within(database()).getByRole('button', { name: '더 보기' }))
        await press(await screen.findByRole('menuitem', { name: 'CSV 넣기' }))
        return screen.findByRole('dialog', { name: 'CSV 넣기' })
    }
    const choose = (dialog: HTMLElement, text: string) =>
        act(async () => {
            fireEvent.change(dialog.querySelector('input[type=file]') ?? dialog, { target: { files: [new File([text], '장보기.csv')] } })
        })

    test('앞의 몇 줄을 보이고, 넣은 뒤 읽지 못한 칸의 수를 알린다', async () => {
        const hub = await start()
        const dialog = await openCsv()
        await choose(dialog, '이름,비용\n우유,2000\n"달걀, 큰 것",5000\n')
        expect((await within(dialog).findAllByRole('columnheader')).map(({ textContent }) => textContent)).toEqual(['이름', '비용'])
        expect(within(dialog).getByRole('cell', { name: '달걀, 큰 것' })).toBeDefined()
        expect(within(dialog).getByText('2줄을 행으로 더합니다.')).toBeDefined()

        await press(within(dialog).getByRole('button', { name: '넣기' }))
        expect(await within(dialog).findByText('행 2개를 더했습니다.', undefined, PATIENCE)).toBeDefined()
        expect(within(dialog).getByText('읽지 못한 칸 1개는 비워 두었습니다.')).toBeDefined()
        expect(hub.csvPieces).toHaveLength(1)
        expect(listTitles()).toContain('우유')
    })

    test('읽을 수 없는 파일은 넣지 못한다', async () => {
        await start()
        const dialog = await openCsv()
        await choose(dialog, '이름,비용')
        expect(await within(dialog).findByRole('alert')).toBeDefined()
        expect(within(dialog).getByRole<HTMLButtonElement>('button', { name: '넣기' }).disabled).toBe(true)
    })
})
