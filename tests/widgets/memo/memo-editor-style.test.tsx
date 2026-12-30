import { afterEach, beforeEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import type { Editor, JSONContent } from '@tiptap/core'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { SetLocaleContext } from '@shared/i18n/use-set-locale'
import memoKo from '@shared/memo/messages/ko.json'
import { createMemoFolder, createMemoPage } from '@tests/support/create-memo-page'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeMemoHub } from '@tests/support/fake-memo-hub'
import { mockMemoNavigation } from '@tests/support/memo-navigation'
import { mockNextIntl } from '@tests/support/next-intl'

const USER = { id: 'user-1', name: '김하늘', email: 'sky@example.com', role: 'admin' }

mock.module('@entities/auth/auth-client', () => ({
    authClient: { signOut: mock(), getSession: async () => ({ data: { user: USER, permissions: {} }, error: null }) },
}))
mockMemoNavigation()
mockNextIntl(memoKo)

const { MemoApp } = await import('@widgets/memo/memo-app/memo-app.client')

const paragraph = (value: string) => ({ type: 'paragraph', content: [{ type: 'text', text: value }] })
const heading = (level: number, value: string) => ({ type: 'heading', attrs: { level, id: value }, content: [{ type: 'text', text: value }] })
const task = (value: string, checked: boolean) => ({ type: 'taskItem', attrs: { checked }, content: [paragraph(value)] })

const PAGES = [
    createMemoFolder({ id: 'notes', systemName: 'notes', title: '메모', position: 'a0' }),
    createMemoFolder({ id: 'work', title: '업무', position: 'a1' }),
    createMemoPage({ id: 'plan', title: '계획', parentId: 'work' }),
]
const PLAN: JSONContent[] = [paragraph('수요일에 배포한다')]
const PATIENCE = { timeout: 10_000 }

const body = () => screen.getByRole('region', { name: '메모 본문' })
const press = (element: HTMLElement) => act(async () => fireEvent.click(element))

const start = async (path: string, bodies: Record<string, JSONContent[]> = { plan: PLAN }, schemaVersion?: number) => {
    window.history.replaceState(null, '', path)
    const hub = setUpFakeMemoHub({ pages: PAGES, bodies, schemaVersion })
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

const findEditor = async () => {
    const element = await within(body()).findByRole<HTMLElement & { editor: Editor }>('textbox', { name: '메모 본문' })
    return element.editor
}

/** Writes as the keyboard does, letter by letter, so that the marks at the beginning of a line work. */
const write = (editor: Editor, value: string) =>
    act(async () => {
        for (const letter of value) {
            const { from, to } = editor.state.selection
            const isHandled = editor.view.someProp('handleTextInput', (handle) =>
                handle(editor.view, from, to, letter, () => editor.state.tr.insertText(letter)),
            )
            if (!isHandled) editor.view.dispatch(editor.state.tr.insertText(letter))
        }
    })
const openMenu = (trigger: HTMLElement) => act(async () => fireEvent.keyDown(trigger, { key: 'Enter' }))
/** The bar of a phone has the same tools below it. */
const findTool = async (name: string) =>
    within((await within(body()).findAllByRole('toolbar', { name: '글 도구' }))[0]!).getByRole('button', { name })
const readText = (editor: Editor) => editor.getText({ blockSeparator: ' ' }).trim().replace(/\s+/g, ' ')

const choose = async (editor: Editor, option: string) => {
    await act(async () => editor.commands.focus('end'))
    await write(editor, ` /${option}`)
    await press(await screen.findByRole('option', { name: option }))
}

beforeEach(() => {
    window.innerWidth = 1440
})

afterEach(() => {
    cleanup()
    window.localStorage.clear()
    Reflect.deleteProperty(globalThis, 'indexedDB')
})

test('글자색과 정렬을 고르면 본문에 보이고 hub 로 간다', async () => {
    const hub = await start('/app/p/plan')
    const editor = await findEditor()
    await act(async () => editor.commands.setTextSelection({ from: 1, to: 4 }))
    await press(await findTool('글 꾸미기'))
    const popover = await screen.findByRole('dialog', { name: '글 꾸미기' })
    await press(within(within(popover).getByRole('radiogroup', { name: '글자색' })).getByRole('radio', { name: '빨강' }))
    await press(within(popover).getByRole('radio', { name: '가운데' }))

    expect(editor.view.dom.querySelector('[data-align=center] [data-ink=red]')?.textContent).toBe('수요일')
    expect(within(popover).getByRole('radio', { name: '가운데' }).getAttribute('aria-checked')).toBe('true')
    await waitFor(
        () =>
            expect(hub.getBody('plan').content?.[0]).toMatchObject({
                attrs: { textAlign: 'center' },
                content: [{ text: '수요일', marks: [{ type: 'textStyle', attrs: { color: 'red' } }] }, { text: '에 배포한다' }],
            }),
        PATIENCE,
    )
})

test('형광펜 단추는 마지막에 고른 색을 쓴다', async () => {
    await start('/app/p/plan')
    const editor = await findEditor()
    await act(async () => editor.commands.setTextSelection({ from: 1, to: 4 }))
    await press(await findTool('글 꾸미기'))
    const popover = await screen.findByRole('dialog', { name: '글 꾸미기' })
    await press(within(within(popover).getByRole('radiogroup', { name: '형광펜' })).getByRole('radio', { name: '초록' }))
    await act(async () => editor.commands.setTextSelection({ from: 6, to: 8 }))
    await press(await findTool('형광펜'))
    expect([...editor.view.dom.querySelectorAll('mark')].map(({ dataset }) => dataset.paint)).toEqual(['green', 'green'])
})

test('단을 넣고 더하고 푼다', async () => {
    await start('/app/p/plan')
    const editor = await findEditor()
    await choose(editor, '2단')
    expect(editor.view.dom.querySelectorAll('[data-body-node=column]')).toHaveLength(2)
    expect(readText(editor)).toBe('수요일에 배포한다')

    await openMenu(await findTool('글 정리'))
    await press(await screen.findByRole('menuitem', { name: '단 더하기' }))
    expect(editor.view.dom.querySelectorAll('[data-body-node=column]')).toHaveLength(3)
    await openMenu(await findTool('글 정리'))
    await press(await screen.findByRole('menuitem', { name: '단 풀기' }))
    expect(editor.view.dom.querySelectorAll('[data-body-node=column]')).toHaveLength(0)
})

test('탭을 눌러 바꾸고 이름을 짓는다', async () => {
    await start('/app/p/plan')
    const editor = await findEditor()
    await choose(editor, '탭')
    const tabs = await within(body()).findByRole('tablist', { name: '탭' })
    await press(within(tabs).getByRole('tab', { name: '탭 2' }))
    await act(async () => void editor.commands.insertContent('둘째 글'))
    expect(within(tabs).getByRole('tab', { selected: true }).textContent).toBe('탭 2')
    expect(editor.view.dom.querySelector('.is-closed-tab')?.textContent.trim()).toBe('수요일에 배포한다')

    await openMenu(within(body()).getByRole('button', { name: '탭 2 탭 메뉴' }))
    await press(await screen.findByRole('menuitem', { name: '이름 바꾸기' }))
    const field = await screen.findByRole('textbox', { name: '탭 이름' })
    await act(async () => fireEvent.change(field, { target: { value: '메뉴' } }))
    await press(screen.getByRole('button', { name: '이름 바꾸기' }))
    expect(await within(tabs).findByRole('tab', { name: '메뉴' })).toBeDefined()
    await act(async () => fireEvent.keyDown(within(tabs).getByRole('tab', { name: '메뉴' }), { key: 'ArrowRight' }))
    expect(within(tabs).getByRole('tab', { selected: true }).textContent).toBe('탭 1')
})

test('콜아웃의 아이콘을 바꾸고, 풀면 글만 남는다', async () => {
    await start('/app/p/plan')
    const editor = await findEditor()
    await choose(editor, '콜아웃')
    await press(await within(body()).findByRole('button', { name: '콜아웃 아이콘' }))
    const field = await screen.findByRole('textbox', { name: '아이콘으로 쓸 글자나 이모지' })
    await act(async () => fireEvent.change(field, { target: { value: '\u{1F468}\u200D\u{1F373} 요리' } }))
    await press(screen.getByRole('button', { name: '넣기' }))
    expect(editor.getJSON().content?.[0]).toMatchObject({ type: 'callout', attrs: { icon: '\u{1F468}\u200D\u{1F373}' } })

    await press(within(body()).getByRole('button', { name: '콜아웃 아이콘' }))
    await press(await screen.findByRole('button', { name: '콜아웃 풀기' }))
    expect(editor.getJSON().content?.map(({ type }) => type)).toEqual(['paragraph'])
})

test('목차는 머리말을 따라 바뀌고, 경로는 폴더로 간다', async () => {
    await start('/app/p/plan', { plan: [{ type: 'breadcrumb' }, { type: 'tableOfContents' }, heading(1, '첫째'), paragraph('글')] })
    const editor = await findEditor()
    const contents = await within(body()).findByRole('navigation', { name: '목차' })
    expect(
        within(contents)
            .getAllByRole('button')
            .map(({ textContent }) => textContent),
    ).toEqual(['첫째'])
    await act(async () => void editor.commands.insertContentAt(editor.state.doc.content.size, heading(2, '둘째')))
    await waitFor(() =>
        expect(
            within(contents)
                .getAllByRole('button')
                .map(({ textContent }) => textContent),
        ).toEqual(['첫째', '둘째']),
    )
    await press(within(contents).getByRole('button', { name: '둘째' }))
    expect(editor.state.selection.$from.parent.textContent).toBe('둘째')

    const way = within(editor.view.dom).getByRole('navigation', { name: '경로' })
    expect(within(way).getByRole('link', { name: '업무' }).getAttribute('href')).toBe('/app/f/work')
    expect(way.querySelector('[aria-current=page]')?.textContent).toBe('계획')
})

test('설정을 켜면 체크한 항목이 목록 아래로 내려간다', async () => {
    const hub = await start('/app/p/plan', { plan: [{ type: 'taskList', content: [task('가', false), task('나', false)] }] })
    const editor = await findEditor()
    await openMenu(screen.getAllByRole('button', { name: /계정 메뉴/ })[0]!)
    await press(await screen.findByRole('menuitem', { name: '설정' }))
    await press(await screen.findByRole('switch', { name: '체크한 항목을 아래로' }))
    await waitFor(() => expect(hub.settingsChanges).toEqual([{ sortsCheckedItems: true }]), PATIENCE)
    await act(async () => fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' }))
    await press(await within(body()).findByRole('checkbox', { name: '끝냄: 가' }))
    expect(readText(editor)).toBe('나 가')

    await openMenu(await findTool('글 정리'))
    await press(await screen.findByRole('menuitem', { name: '체크한 것 지우기' }))
    expect(readText(editor)).toBe('나')
})
