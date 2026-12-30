import { afterEach, beforeEach, describe, expect, mock, spyOn, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import * as sonner from 'sonner'
import type { Editor, JSONContent } from '@tiptap/core'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import type { Automation } from '@entities/memo/automation/automation.schema'
import { SetLocaleContext } from '@shared/i18n/use-set-locale'
import memoKo from '@shared/memo/messages/ko.json'
import { createMemoFolder, createMemoPage } from '@tests/support/create-memo-page'
import { createMemoOption, createMemoProperty, createMemoSource, createMemoView } from '@tests/support/create-memo-source'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { createMemoAutomation } from '@tests/support/fake-memo-automations'
import { setUpFakeMemoHub } from '@tests/support/fake-memo-hub'
import { mockMemoNavigation } from '@tests/support/memo-navigation'
import { mockNextIntl } from '@tests/support/next-intl'

const PATIENCE = { timeout: 10_000 }
const USER = { id: 'user-1', name: '김하늘', email: 'sky@example.com', role: 'admin' }

const toast = Object.assign(mock(), { success: mock(), error: mock() })
mock.module('sonner', () => ({ ...sonner, toast }))
mock.module('@entities/auth/auth-client', () => ({
    authClient: { signOut: mock(), getSession: async () => ({ data: { user: USER, permissions: {} }, error: null }) },
}))
mockMemoNavigation()
mockNextIntl(memoKo)

const { MemoApp } = await import('@widgets/memo/memo-app/memo-app.client')

const PROPERTIES = [
    createMemoProperty('title', { id: 'name', name: '이름' }),
    createMemoProperty('status', {
        id: 'state',
        name: '상태',
        options: [createMemoOption({ id: 'todo', name: '할 일', group: 'todo' }), createMemoOption({ id: 'done', name: '끝', group: 'complete' })],
    }),
    createMemoProperty('date', { id: 'due', name: '끝낸 날' }),
    createMemoProperty('button', { id: 'finish', name: '끝내기', config: { automationId: 'b-row' } }),
]
const ROW_BUTTON = createMemoAutomation({
    id: 'b-row',
    pageId: 'tasks',
    sourceId: 'rows',
    name: '끝냄',
    actions: [
        { type: 'confirm', text: '정말 끝냈습니까?' },
        { type: 'set_values', values: { state: { status: 'done' }, due: { take: 'today' } } },
    ],
})
const TEXT_BUTTON = createMemoAutomation({
    id: 'b-text',
    pageId: 'week',
    name: '회의 열기',
    actions: [
        { type: 'insert', markdown: '- [ ] 새 안건', place: 'below' },
        { type: 'insert', markdown: '정한 것', place: 'below' },
        { type: 'open', address: 'https://meet.example.com/week' },
    ],
})

const paragraph = (value: string, id: string, href?: string): JSONContent => ({
    type: 'paragraph',
    attrs: { id },
    content: [{ type: 'text', text: value, ...(href === undefined ? {} : { marks: [{ type: 'link', attrs: { href } }] }) }],
})

const press = (element: HTMLElement) => act(async () => fireEvent.click(element))
const openMenu = (element: HTMLElement) => act(async () => fireEvent.keyDown(element, { key: 'Enter' }))
const fill = (element: HTMLElement, value: string) => act(async () => fireEvent.change(element, { target: { value } }))

const start = async (path: string, automations: readonly Automation[] = [ROW_BUTTON, TEXT_BUTTON]) => {
    window.history.replaceState(null, '', path)
    const hub = setUpFakeMemoHub({
        pages: [
            createMemoFolder({ id: 'notes', systemName: 'notes', title: '메모', position: 'a0' }),
            createMemoPage({ id: 'week', title: '주간 회의', parentId: 'notes' }),
            createMemoPage({ id: 'tasks', kind: 'database', title: '할 일', parentId: 'notes' }),
            createMemoPage({ id: 'one', title: '표 화면', parentId: 'tasks', sourceId: 'rows' }),
        ],
        sources: [createMemoSource({ id: 'rows', databaseId: 'tasks', properties: PROPERTIES })],
        views: [createMemoView({ id: 'all', pageId: 'tasks', sourceId: 'rows' })],
        bodies: { week: [paragraph('안건', 'w-1'), paragraph('회의 열기', 'w-2', '/app/b/b-text'), paragraph('끝', 'w-3')] },
        automations,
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

const findList = async () => {
    await screen.findByRole('grid', { name: '표' }, PATIENCE)
    await press(screen.getByRole('button', { name: '자동화' }))
    return screen.findByRole('dialog', { name: '자동화' })
}

const addAction = async (dialog: HTMLElement, name: string) => {
    await openMenu(within(dialog).getByRole('button', { name: '할 일 더하기' }))
    await press(await screen.findByRole('menuitem', { name }))
}

const findBody = async () => {
    const region = await screen.findByRole('region', { name: '메모 본문' })
    return (await within(region).findByRole<HTMLElement & { editor: Editor }>('textbox', { name: '메모 본문' }, PATIENCE)).editor
}

beforeEach(() => {
    window.innerWidth = 1440
    toast.mockClear()
    toast.error.mockClear()
})

afterEach(() => {
    cleanup()
    mock.restore()
    window.localStorage.clear()
    Reflect.deleteProperty(globalThis, 'indexedDB')
})

describe('버튼 속성', () => {
    test('먼저 묻고, 그 행에 버튼의 일을 시킨다', async () => {
        const hub = await start('/app/p/tasks')
        await press(await screen.findByRole('button', { name: '끝냄' }, PATIENCE))
        const question = await screen.findByRole('alertdialog')
        expect(within(question).getByText('정말 끝냈습니까?')).toBeDefined()
        expect(hub.automations.presses).toEqual([])

        await press(within(question).getByRole('button', { name: '계속' }))
        await waitFor(() => expect(hub.automations.presses).toEqual([{ id: 'b-row', rowId: 'one' }]))
    })

    test('취소하면 아무 일도 하지 않는다', async () => {
        const hub = await start('/app/p/tasks')
        await press(await screen.findByRole('button', { name: '끝냄' }, PATIENCE))
        await press(within(await screen.findByRole('alertdialog')).getByRole('button', { name: '취소' }))
        await waitFor(() => expect(screen.getByRole('button', { name: '끝냄' }).getAttribute('aria-busy')).toBeNull())
        expect(hub.automations.presses).toEqual([])
    })

    test('새 속성은 버튼을 먼저 만들고, 할 일을 정하는 창을 연다', async () => {
        const hub = await start('/app/p/tasks')
        await screen.findByRole('grid', { name: '표' }, PATIENCE)
        await press(screen.getByRole('button', { name: '속성' }))
        await press(await screen.findByRole('button', { name: '속성 추가' }))
        const dialog = await screen.findByRole('dialog', { name: '속성 추가' })
        await fill(within(dialog).getByRole('textbox', { name: '속성 이름' }), '미루기')
        await fill(within(dialog).getByRole('combobox', { name: '종류' }), 'button')
        await press(within(dialog).getByRole('button', { name: '속성 추가' }))

        const editor = await screen.findByRole('dialog', { name: '버튼 고치기' }, PATIENCE)
        const made = hub.automations.list().at(-1)
        expect(made).toMatchObject({ name: '미루기', sourceId: 'rows', actions: [] })
        expect(hub.structure.sources.get('rows')?.properties.at(-1)).toMatchObject({ type: 'button', config: { automationId: made?.id } })

        await addAction(editor, '이 행 보관하기')
        await press(within(editor).getByRole('button', { name: '저장' }))
        await waitFor(() => expect(hub.automations.list().at(-1)?.actions).toEqual([{ type: 'archive' }]))
    })
})

describe('자동화', () => {
    test('멈춘 것을 맨 위에 까닭과 함께 보이고 다시 켠다', async () => {
        const stopped = createMemoAutomation({
            id: 'stopped',
            pageId: 'tasks',
            sourceId: 'rows',
            name: '알리기',
            trigger: { type: 'rows', on: ['added'], propertyIds: [], filter: null },
            actions: [{ type: 'webhook', webhookId: 'w' }],
            isActive: false,
            failure: { error: { code: 'MEMO_WEBHOOK_NOT_FOUND' } },
        })
        const hub = await start('/app/p/tasks', [ROW_BUTTON, stopped])
        const dialog = await findList()
        await within(dialog).findByText('알리기')
        const [first] = within(within(dialog).getByRole('list', { name: '자동화' })).getAllByRole('listitem')
        expect(first?.textContent).toContain('알리기행이 생길 때 · 웹훅 보내기쓰던 웹훅이 없어졌습니다.')

        await press(within(dialog).getByRole('button', { name: '다시 켜기' }))
        await waitFor(() => expect(within(dialog).queryByRole('button', { name: '다시 켜기' })).toBeNull())
        expect(hub.automations.list().find(({ id }) => id === 'stopped')).toMatchObject({ isActive: true, failure: null })
    })

    test('권한이 없어 멈춘 자동화는 hub 가 주는 이름으로 까닭을 말한다', async () => {
        const stopped = createMemoAutomation({
            id: 'stopped',
            pageId: 'tasks',
            sourceId: 'rows',
            name: '알리기',
            trigger: { type: 'rows', on: ['added'], propertyIds: [], filter: null },
            actions: [{ type: 'webhook', webhookId: 'w' }],
            isActive: false,
            failure: { error: { code: 'MEMO_NOT_ALLOWED' } },
        })
        await start('/app/p/tasks', [ROW_BUTTON, stopped])
        await within(await findList()).findByText(/이 일을 할 권한이 없습니다/)
    })

    test('언제와 무엇을 정해 만든다', async () => {
        const hub = await start('/app/p/tasks')
        await press(within(await findList()).getByRole('button', { name: '새 자동화' }))
        const dialog = await screen.findByRole('dialog', { name: '새 자동화' })
        const submit = within(dialog).getByRole('button', { name: '만들기' })
        await fill(within(dialog).getByRole('textbox', { name: '이름' }), '끝낸 날 적기')
        await press(within(dialog).getByRole('button', { name: '행이 바뀜' }))
        await press(within(dialog).getByRole('button', { name: '행이 생김' }))
        await press(within(within(dialog).getByRole('list', { name: '살필 속성' })).getByRole('button', { name: '상태' }))
        expect(submit).toHaveProperty('disabled', true)

        await addAction(dialog, '이 행 고치기')
        await openMenu(within(dialog).getByRole('button', { name: '속성 더하기' }))
        await press(await screen.findByRole('menuitem', { name: '끝낸 날' }))
        await fill(within(dialog).getByRole('combobox', { name: '끝낸 날에 넣을 것' }), 'today')
        await addAction(dialog, '알림 보내기')
        await fill(within(dialog).getByRole('textbox', { name: '알림의 글' }), '{title} 끝')
        await press(submit)

        await waitFor(() => expect(hub.automations.list()).toHaveLength(3))
        expect(hub.automations.list().at(-1)).toMatchObject({
            sourceId: 'rows',
            name: '끝낸 날 적기',
            trigger: { type: 'rows', on: ['edited'], propertyIds: ['state'], filter: null },
            actions: [
                { type: 'set_values', values: { due: { take: 'today' } } },
                { type: 'notify', to: ['owner'], text: '{title} 끝' },
            ],
        })
        expect(await screen.findByText(/상태 속성이 바뀔 때/)).toBeDefined()
    })

    test('정한 때마다로 바꾸면 행이 있어야 하는 일을 막는다', async () => {
        await start('/app/p/tasks')
        await press(within(await findList()).getByRole('button', { name: '새 자동화' }))
        const dialog = await screen.findByRole('dialog', { name: '새 자동화' })
        await fill(within(dialog).getByRole('textbox', { name: '이름' }), '치우기')
        await addAction(dialog, '이 행 보관하기')
        expect(within(dialog).getByRole('button', { name: '만들기' })).toHaveProperty('disabled', false)
        await press(within(dialog).getByRole('radio', { name: '정한 때마다' }))
        expect(within(dialog).getByRole('alert').textContent).toContain('할 수 없는 일입니다')
        expect(within(dialog).getByRole('button', { name: '만들기' })).toHaveProperty('disabled', true)
    })

    test('물어본 뒤 지운다', async () => {
        const hub = await start('/app/p/tasks')
        const dialog = await findList()
        await openMenu(await within(dialog).findByRole('button', { name: '끝냄 메뉴' }))
        await press(await screen.findByRole('menuitem', { name: '지우기' }))
        await press(within(await screen.findByRole('alertdialog')).getByRole('button', { name: '지우기' }))
        await waitFor(() => expect(hub.automations.list().map(({ id }) => id)).toEqual(['b-text']))
    })
})

describe('본문의 버튼', () => {
    test('누르면 일을 시키고, 글을 넣고, 주소를 연다', async () => {
        const hub = await start('/app/p/week')
        const editor = await findBody()
        const tab = { opener: window, location: { replace: mock() } }
        const open = spyOn(window, 'open').mockImplementation(() => tab as unknown as Window)
        const pos = editor.state.doc.child(0).nodeSize + 2
        await act(async () => {
            const link = editor.view.dom.querySelector('a[href="/app/b/b-text"]')
            const event = new MouseEvent('click', { bubbles: true })
            Object.defineProperty(event, 'target', { value: link })
            editor.view.someProp('handleClick', (handle) => handle(editor.view, pos, event))
        })
        await waitFor(() => expect(hub.insertions).toHaveLength(2), PATIENCE)
        expect(hub.automations.presses).toEqual([{ id: 'b-text', rowId: null }])
        expect(hub.insertions[1]).toMatchObject({ pageId: 'week', body: { markdown: '- [ ] 새 안건', position: { after: 'w-2' } } })
        expect(open).toHaveBeenCalledTimes(1)
        expect(tab.location.replace).toHaveBeenCalledWith('https://meet.example.com/week')
        expect(tab.opener).toBeNull()
    })

    test('커서가 버튼에 있으면 Mod-Enter로도 누른다', async () => {
        const hub = await start('/app/p/week', [
            createMemoAutomation({ id: 'b-text', pageId: 'week', actions: [{ type: 'add_page', title: '안건', markdown: '' }] }),
        ])
        const editor = await findBody()
        await act(async () => {
            editor.commands.setTextSelection(editor.state.doc.child(0).nodeSize + 3)
            fireEvent.keyDown(editor.view.dom, { key: 'Enter', ctrlKey: true })
        })
        await waitFor(() => expect(hub.automations.presses).toEqual([{ id: 'b-text', rowId: null }]))
    })

    test('/버튼으로 만들어 커서 자리에 넣는다', async () => {
        const hub = await start('/app/p/week')
        const editor = await findBody()
        await act(async () => {
            editor.commands.focus('end')
            editor.view.dispatch(editor.state.tr.insertText(' /버튼'))
        })
        await press(await screen.findByRole('option', { name: /버튼/ }))
        const dialog = await screen.findByRole('dialog', { name: '새 버튼' }, PATIENCE)
        await fill(within(dialog).getByRole('textbox', { name: '버튼 이름' }), '할 일 더하기')
        await addAction(dialog, '행 만들기')
        await fill(within(dialog).getByRole('combobox', { name: '데이터베이스' }), 'rows')
        await press(within(dialog).getByRole('button', { name: '만들기' }))

        await waitFor(() => expect(hub.automations.list()).toHaveLength(3), PATIENCE)
        const made = hub.automations.list().at(-1)
        expect(made).toMatchObject({ pageId: 'week', sourceId: null, trigger: { type: 'button' }, actions: [{ type: 'add_row', sourceId: 'rows' }] })
        await waitFor(() => expect(JSON.stringify(editor.getJSON())).toContain(`/app/b/${made?.id}`))
    })
})
