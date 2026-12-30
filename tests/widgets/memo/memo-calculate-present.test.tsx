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
import { visitMemoScreen } from '@tests/support/visit-memo-screen'

const USER = { id: 'user-1', name: '김하늘', email: 'sky@example.com', role: 'admin' }

mock.module('@entities/auth/auth-client', () => ({
    authClient: { signOut: mock(), getSession: async () => ({ data: { user: USER, permissions: {} }, error: null }) },
}))
mockMemoNavigation()
mockNextIntl(memoKo)

const { MemoApp } = await import('@widgets/memo/memo-app/memo-app.client')

const paragraph = (value: string) => ({ type: 'paragraph', content: [{ type: 'text', text: value }] })

const PAGES = [
    createMemoFolder({ id: 'notes', systemName: 'notes', title: '메모', position: 'a0' }),
    createMemoFolder({ id: 'work', title: '업무', position: 'a1' }),
    createMemoPage({ id: 'plan', title: '계획', parentId: 'work' }),
    createMemoPage({ id: 'release', title: '배포 목록', parentId: 'work' }),
]
const PATIENCE = { timeout: 10_000 }

const body = () => screen.getByRole('region', { name: '메모 본문' })
const press = (element: HTMLElement) => act(async () => fireEvent.click(element))

const start = async (path: string, bodies: Record<string, JSONContent[]>) => {
    window.history.replaceState(null, '', path)
    const hub = setUpFakeMemoHub({ pages: PAGES, bodies })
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
const pressKey = (key: string) => act(async () => fireEvent.keyDown(document.activeElement ?? document.body, { key }))
const readLines = (editor: Editor) => editor.getText({ blockSeparator: '|' })
const findAnswer = () => document.querySelector('.memo-result')?.firstChild?.textContent

const openAtEnd = async (...blocks: JSONContent[]) => {
    const hub = await start('/app/p/plan', { plan: blocks })
    const editor = await findEditor()
    await act(async () => editor.commands.focus('end'))
    return { hub, editor }
}

const openSettings = async () => {
    await visitMemoScreen('/app/settings/writing')
    return screen.findByRole('radiogroup', { name: '계산의 답' })
}

beforeEach(() => {
    window.innerWidth = 1440
})

afterEach(() => {
    cleanup()
    window.localStorage.clear()
    Reflect.deleteProperty(globalThis, 'indexedDB')
})

test('받은 답은 식이나 위의 값이 바뀌면 따라 바뀌고, 고쳐 쓴 답은 그대로 있다', async () => {
    const { editor } = await openAtEnd(paragraph('단가 = 1,500'), paragraph('단가 * 2 = 3,000'), paragraph('단가 * 3 = 9'))
    await act(async () => editor.commands.insertContentAt({ from: 6, to: 11 }, '2,000'))
    expect(readLines(editor)).toBe('단가 = 2,000|단가 * 2 = 4,000|단가 * 3 = 9')
})

test('바로 넣기를 고르면 = 를 쓸 때 답이 들어간다', async () => {
    const { hub } = await openAtEnd(paragraph('2 + 3'))
    await press(within(await openSettings()).getByRole('radio', { name: '바로 넣기' }))
    expect(hub.settingsChanges).toEqual([{ mathResults: 'insert' }])
    await visitMemoScreen('/app/p/plan')
    const editor = await findEditor()
    await act(async () => editor.commands.focus('end'))
    await write(editor, ' =')
    expect(readLines(editor)).toBe('2 + 3 = 5')
})

test('단위를 바꾸고, 환율은 하루에 한 번만 묻는다', async () => {
    const asked: string[] = []
    const { hub, editor } = await openAtEnd(paragraph('5 km in m'))
    const fetchHub = globalThis.fetch
    globalThis.fetch = Object.assign(
        async (...[input, init]: Parameters<typeof fetch>) => {
            const url = input instanceof Request ? input.url : String(input)
            if (!url.includes('frankfurter')) return fetchHub(input, init)
            asked.push(url)
            return Response.json([
                { quote: 'USD', rate: 1.25 },
                { quote: 'KRW', rate: 1750 },
            ])
        },
        { preconnect: fetchHub.preconnect },
    )
    await write(editor, ' =')
    expect(findAnswer()).toBe('5,000 m')
    expect(asked).toEqual([])

    await act(async () => editor.commands.insertContent([paragraph('20달러를 원으로')]))
    await write(editor, ' =')
    await waitFor(() => expect(findAnswer()).toBe('28,000원'), PATIENCE)
    await act(async () => editor.commands.insertContent([paragraph('100달러를 원으로')]))
    await write(editor, ' =')
    expect(findAnswer()).toBe('140,000원')
    expect(asked).toHaveLength(1)
    expect(hub).toBeDefined()
})

test('식의 숫자를 밀면 답까지 바뀐다', async () => {
    const { editor } = await openAtEnd(paragraph('18,000 + 6,400 = 24,400'))
    await act(async () => editor.commands.setTextSelection(3))
    const handle = await screen.findByRole('slider', { name: '숫자 밀어 바꾸기' })
    await act(async () => {
        fireEvent.pointerDown(handle, { clientX: 100, pointerId: 1 })
        fireEvent.pointerMove(handle, { clientX: 112, pointerId: 1 })
        fireEvent.pointerUp(handle, { clientX: 112, pointerId: 1 })
    })
    expect(readLines(editor)).toBe('20,000 + 6,400 = 26,400')
    await act(async () => fireEvent.keyDown(screen.getByRole('slider', { name: '숫자 밀어 바꾸기' }), { key: 'ArrowLeft' }))
    expect(readLines(editor)).toBe('10,000 + 6,400 = 16,400')
})

test('/그래프 로 식을 그림으로 보고, 값을 밀어도 글은 그대로다', async () => {
    const { editor } = await openAtEnd({
        type: 'codeBlock',
        attrs: { language: 'graph' },
        content: [{ type: 'text', text: 'a = 1\ny = a * x^2' }],
    })
    const picture = await screen.findByRole('application', { name: '그래프: y = a * x^2' }, PATIENCE)
    const drawn = picture.innerHTML
    await act(async () => fireEvent.keyDown(screen.getByRole('slider', { name: 'a' }), { key: 'ArrowRight' }))
    await waitFor(() => expect(screen.getByRole('application', { name: '그래프: y = a * x^2' }).innerHTML === drawn).toBe(false), PATIENCE)
    expect(editor.getText()).toContain('a = 1')
})

test('구분선으로 나눈 장을 발표하고 Esc 로 마친다', async () => {
    const { hub } = await openAtEnd(
        paragraph('첫 장의 글'),
        { type: 'horizontalRule' },
        paragraph('둘째 장의 글'),
        { type: 'horizontalRule' },
        paragraph('셋째 장의 글'),
    )
    await openMenu(within(body()).getAllByRole('button', { name: '더 보기' })[0]!)
    await press(await screen.findByRole('menuitem', { name: '발표하기' }))
    const stage = await screen.findByRole('dialog', { name: '발표: 계획' }, PATIENCE)
    await within(stage).findByRole('document', { name: '3장 가운데 1번째' }, PATIENCE)
    expect(stage.textContent).toContain('첫 장의 글')
    expect(within(stage).getByRole('heading', { level: 1, name: '계획' })).toBeDefined()

    await pressKey('ArrowRight')
    await within(stage).findByRole('document', { name: '3장 가운데 2번째' }, PATIENCE)
    expect(stage.textContent).toContain('둘째 장의 글')
    expect(stage.textContent).not.toContain('첫 장의 글')
    await pressKey(' ')
    await within(stage).findByRole('document', { name: '3장 가운데 3번째' }, PATIENCE)
    expect(within(stage).getByRole<HTMLButtonElement>('button', { name: '다음 장' }).disabled).toBe(true)
    await press(within(stage).getByRole('button', { name: '이전 장' }))
    await within(stage).findByRole('document', { name: '3장 가운데 2번째' }, PATIENCE)

    await pressKey('Escape')
    await waitFor(() => expect(screen.queryByRole('dialog', { name: '발표: 계획' }) === null).toBe(true), PATIENCE)
    expect(hub.getBody('plan').content).toHaveLength(5)
})
