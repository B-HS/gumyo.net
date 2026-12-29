import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import * as sonner from 'sonner'
import type { Editor, JSONContent } from '@tiptap/core'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { SetLocaleContext } from '@shared/i18n/use-set-locale'
import memoKo from '@shared/memo/messages/ko.json'
import { createMemoFolder, createMemoPage } from '@tests/support/create-memo-page'
import { createMemoProperty, createMemoSource, createMemoView } from '@tests/support/create-memo-source'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeMemoHub } from '@tests/support/fake-memo-hub'
import { mockMemoNavigation } from '@tests/support/memo-navigation'
import { mockNextIntl } from '@tests/support/next-intl'

const PATIENCE = { timeout: 10_000 }
const USER = { id: 'user-1', name: '김하늘', email: 'sky@example.com', role: 'admin' }

mock.module('sonner', () => ({ ...sonner, toast: Object.assign(mock(), { success: mock(), error: mock() }) }))
mock.module('@entities/auth/auth-client', () => ({
    authClient: { signOut: mock(), getSession: async () => ({ data: { user: USER, permissions: {} }, error: null }) },
}))
mockMemoNavigation()
mockNextIntl(memoKo)

const { MemoApp } = await import('@widgets/memo/memo-app/memo-app.client')

const paragraph = (value: string, id: string) => ({ type: 'paragraph', attrs: { id }, content: [{ type: 'text', text: value }] })
const cell = (value: string) => ({ type: 'tableCell', content: [paragraph(value, `c-${value}`)] })

const PAGES = [
    createMemoFolder({ id: 'notes', systemName: 'notes', title: '메모', position: 'a0' }),
    createMemoPage({ id: 'week', title: '주간 회의', parentId: 'notes' }),
    createMemoPage({ id: 'tasks', kind: 'database', title: '할 일', parentId: 'notes' }),
    createMemoPage({ id: 'one', title: '표 화면', parentId: 'tasks', sourceId: 'rows', values: { done: { checkbox: true } } }),
    createMemoPage({ id: 'two', title: '알림 API', parentId: 'tasks', sourceId: 'rows', position: 'a1' }),
]
const SOURCES = [
    createMemoSource({
        id: 'rows',
        databaseId: 'tasks',
        properties: [createMemoProperty('title', { id: 'name', name: '이름' }), createMemoProperty('checkbox', { id: 'done', name: '끝' })],
    }),
]
const LEFT = { filter: { match: 'all' as const, conditions: [{ propertyId: 'done', operator: 'is', value: false }] } }
const VIEWS = [
    createMemoView({ id: 'all', pageId: 'tasks', sourceId: 'rows' }),
    createMemoView({ id: 'left', pageId: 'week', blockId: 'b-1', sourceId: 'rows', name: '남은 일', config: LEFT }),
    createMemoView({ id: 'every', pageId: 'week', blockId: 'b-1', sourceId: 'rows', name: '모두', position: 'a1' }),
]
const LINK = { type: 'pageLink', attrs: { id: 'b-1', pageId: 'tasks' } }
const TABLE = {
    type: 'table',
    attrs: { id: 't-1' },
    content: ['우유', '빵'].map((name) => ({ type: 'tableRow', content: [cell(name)] })),
}

const body = () => screen.getByRole('region', { name: '메모 본문' })
const press = (element: HTMLElement) => act(async () => fireEvent.click(element))
const start = async (path: string, bodies: Record<string, JSONContent[]>) => {
    window.history.replaceState(null, '', path)
    const hub = setUpFakeMemoHub({ pages: PAGES, sources: SOURCES, views: VIEWS, bodies })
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

const findText = async (name: string) => {
    const element = await within(body()).findByRole<HTMLElement & { editor: Editor }>('textbox', { name })
    return element.editor
}
const findBody = () => findText('메모 본문')

beforeEach(() => {
    window.innerWidth = 1440
})

afterEach(() => {
    cleanup()
    window.localStorage.clear()
    Reflect.deleteProperty(globalThis, 'indexedDB')
})

const embedded = () => within(body()).findByRole('region', { name: '할 일' }, PATIENCE)

describe('메모 안의 데이터베이스', () => {
    test('그 블록의 보기를 보이고, 다른 보기로 제자리에서 바꾼다', async () => {
        const hub = await start('/app/p/week', { week: [paragraph('이번 주', 'w-1'), LINK] })
        const view = await embedded()
        expect(within(view).getByRole('link', { name: '알림 API' }).getAttribute('href')).toBe('/app/p/tasks?row=two')
        expect(within(view).queryAllByText('표 화면')).toHaveLength(0)

        await press(within(view).getByRole('button', { name: '모두' }))
        expect(within(view).getByText('표 화면')).toBeDefined()
        expect(window.location.pathname).toBe('/app/p/week')

        const text = hub.getBody('week')
        await act(async () => fireEvent.keyDown(within(view).getByText('알림 API').closest('td') ?? view, { key: 'ArrowRight' }))
        await press(within(view).getAllByRole('button', { name: '새 행' }).at(0)!)
        await waitFor(() => expect(hub.listRows('rows')).toHaveLength(3))
        expect(hub.getBody('week')).toEqual(text)
    })

    test('더한 보기는 이 블록의 것이다', async () => {
        const hub = await start('/app/p/week', { week: [LINK] })
        const view = await embedded()
        await act(async () => fireEvent.keyDown(within(view).getByRole('button', { name: '보기 추가' }), { key: 'Enter' }))
        await press(await screen.findByRole('menuitem', { name: '보드' }))
        await waitFor(() => expect(hub.structure.getView('new-view') ?? [...hub.calls].at(-1)).toBeDefined())
        const sent = hub.calls.findLast(({ path, method }) => path === '/api/memo/views' && method === 'POST')
        expect(sent?.body).toMatchObject({ pageId: 'week', blockId: 'b-1', sourceId: 'rows', type: 'board' })
    })

    test('보기가 없으면 데이터베이스로 가는 링크다', async () => {
        await start('/app/p/week', { week: [{ type: 'pageLink', attrs: { id: 'b-2', pageId: 'tasks' } }] })
        await findBody()
        const link = await within(body()).findByRole('link', { name: '할 일' })
        expect(link.getAttribute('href')).toBe('/app/p/tasks')
        expect(within(body()).queryAllByRole('grid')).toHaveLength(0)
    })
})

const openDialog = async (editor: Editor) => {
    await act(async () => {
        editor.commands.focus('end')
        editor.view.dispatch(editor.state.tr.insertText('/데이터'))
    })
    await press(await screen.findByRole('option', { name: /데이터베이스/ }))
    return screen.findByRole('dialog', { name: '데이터베이스' })
}

describe('데이터베이스 넣기', () => {
    test('있는 데이터베이스를 골라 넣는다', async () => {
        const hub = await start('/app/p/week', { week: [paragraph('이번 주 ', 'w-1')] })
        const dialog = await openDialog(await findBody())
        await press(within(dialog).getByRole('button', { name: '할 일' }))
        await waitFor(() => expect(screen.queryAllByRole('dialog')).toHaveLength(0), PATIENCE)
        expect(within(await embedded()).getByText('표 화면')).toBeDefined()
        await waitFor(() => expect(hub.getBody('week').content?.map(({ type }) => type)).toEqual(['paragraph', 'pageLink', 'paragraph']), PATIENCE)
        const id = hub.getBody('week').content?.[1]?.attrs?.id
        const sent = hub.calls.findLast(({ path, method }) => path === '/api/memo/views' && method === 'POST')
        expect(sent?.body).toMatchObject({ pageId: 'week', blockId: id, sourceId: 'rows', type: 'table' })
    })

    test('새로 만들면 이 메모 아래에 생긴다', async () => {
        const hub = await start('/app/p/week', { week: [paragraph('이번 주 ', 'w-1')] })
        const editor = await findBody()
        await press(within(await openDialog(editor)).getByRole('button', { name: '새 데이터베이스' }))
        await act(async () => fireEvent.change(await screen.findByRole('textbox', { name: '데이터베이스 이름' }), { target: { value: '장보기' } }))
        await press(screen.getByRole('button', { name: '만들기' }))
        await waitFor(() => expect(screen.queryAllByRole('dialog')).toHaveLength(0), PATIENCE)
        expect(await within(body()).findByRole('region', { name: '장보기' }, PATIENCE)).toBeDefined()
        const link = editor.getJSON().content.find(({ type }) => type === 'childPage')
        expect(hub.calls.some(({ body: sent }) => JSON.stringify(sent ?? null).includes('"parentId":"week"'))).toBe(true)
        expect(link?.attrs?.pageId).toBeString()
    })

    test('연결이 없으면 넣지 않고 알린다', async () => {
        const hub = await start('/app/p/week', { week: [paragraph('이번 주 ', 'w-1')] })
        const editor = await findBody()
        const dialog = await openDialog(editor)
        hub.setOffline(true)
        await press(within(dialog).getByRole('button', { name: '할 일' }))
        await waitFor(() => expect(sonner.toast.error).toHaveBeenCalled(), PATIENCE)
        expect(editor.getJSON().content.map(({ type }) => type)).toEqual(['paragraph'])
    })
})

describe('표를 데이터베이스로 바꾸기', () => {
    test('손잡이의 메뉴에서 바꾸면 그 자리에 보기가 남는다', async () => {
        await start('/app/p/week', {
            week: [{ type: 'heading', attrs: { id: 'h-1', level: 2 }, content: [{ type: 'text', text: '장보기' }] }, TABLE],
        })
        const editor = await findBody()
        const at = editor.state.doc.firstChild?.nodeSize ?? 0
        editor.view.posAtCoords = () => ({ pos: at + 1, inside: at, affinity: 1 })
        const frame = document.querySelector('[data-slot=body-editor]') ?? body()
        await act(async () => fireEvent.pointerMove(frame, { pointerType: 'mouse', clientX: 10, clientY: 10 }))
        const handle = document.querySelector<HTMLElement>('[data-slot=block-handle]')
        if (handle === null) throw new Error('no handle')
        handle.setPointerCapture = () => undefined
        await act(async () => {
            fireEvent.pointerDown(handle, { button: 0 })
            fireEvent.pointerUp(handle)
        })
        await press(await screen.findByRole('menuitem', { name: '데이터베이스로 바꾸기' }))
        expect(await within(body()).findByRole('region', { name: '장보기' }, PATIENCE)).toBeDefined()
        expect(editor.getJSON().content.map(({ type }) => type)).toContain('childPage')
        expect(editor.getJSON().content.map(({ type }) => type)).not.toContain('table')
    })
})
