import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, cleanup, createEvent, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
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

const paragraph = (value: string, id: string) => ({ type: 'paragraph', attrs: { id }, content: [{ type: 'text', text: value }] })
const original = (id: string, content: JSONContent[]) => ({ type: 'syncedBlock', attrs: { id }, content })
const copyOf = (sourcePageId: string, sourceBlockId: string) => ({
    type: 'syncedBlock',
    attrs: { id: `copy-${sourceBlockId}`, sourcePageId, sourceBlockId },
})

const PAGES = [
    createMemoFolder({ id: 'notes', systemName: 'notes', title: '메모', position: 'a0' }),
    createMemoPage({ id: 'rules', title: '회의 규칙', parentId: 'notes' }),
    createMemoPage({ id: 'week', title: '주간 회의', parentId: 'notes' }),
    createMemoPage({ id: 'old', title: '지난 규칙', parentId: 'notes', trashedAt: '2026-12-28T00:00:00.000Z', trashRootId: 'old' }),
]
const RULES = [
    paragraph('모두에게', 'r-1'),
    original('s-1', [paragraph('10분 전에 모인다', 's-1-1'), paragraph('끝나면 정리한다', 's-1-2')]),
    paragraph('끝', 'r-2'),
]

const body = () => screen.getByRole('region', { name: '메모 본문' })
const press = (element: HTMLElement) => act(async () => fireEvent.click(element))
const choose = async (name: string) => {
    await act(async () => fireEvent.keyDown(within(body()).getByRole('button', { name: '동기화 블록 메뉴' }), { key: 'Enter' }))
    await press(await screen.findByRole('menuitem', { name }))
}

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

const findText = async (name: string) => {
    const element = await within(body()).findByRole<HTMLElement & { editor: Editor }>('textbox', { name })
    return element.editor
}
const findBody = () => findText('메모 본문')
const findCopied = () => findText('동기화 블록의 글: 회의 규칙')
const listTypes = (content: JSONContent[] = []) => content.map(({ type }) => type)

beforeEach(() => {
    window.innerWidth = 1440
})

afterEach(() => {
    cleanup()
    window.localStorage.clear()
    Reflect.deleteProperty(globalThis, 'indexedDB')
    Reflect.deleteProperty(document, 'execCommand')
})

describe('복사한 동기화 블록', () => {
    test('원본의 글이 보이고, 여기서 고치면 원본 메모로 간다', async () => {
        const hub = await start('/app/p/week', { rules: RULES, week: [paragraph('이번 주', 'w-1'), copyOf('rules', 's-1')] })
        await findBody()
        const copied = await findCopied()
        expect(copied.getText()).toContain('10분 전에 모인다')
        expect(within(body()).getByRole('link', { name: '회의 규칙' }).getAttribute('href')).toBe('/app/p/rules?in=all')

        const week = hub.getBody('week')
        await act(async () => {
            copied.commands.focus('end')
            copied.commands.insertContent(' 꼭')
        })
        await waitFor(() => expect(hub.getBody('rules').content?.[1]?.content?.[1]?.content?.[0]?.text).toBe('끝나면 정리한다 꼭'), {
            timeout: 3000,
        })
        const rules = hub.getBody('rules').content ?? []
        expect(listTypes(rules)).toEqual(['paragraph', 'syncedBlock', 'paragraph'])
        expect(rules[1]?.attrs?.id).toBe('s-1')
        expect(rules[1]?.content?.map(({ attrs }) => attrs?.id)).toEqual(['s-1-1', 's-1-2'])
        expect(hub.getBody('week')).toEqual(week)
    })

    test('같은 메모에서 원본을 고치면 바로 따라 바뀐다', async () => {
        await start('/app/p/rules', { rules: [...RULES, copyOf('rules', 's-1')] })
        const editor = await findBody()
        const copied = await findCopied()
        await act(async () => editor.commands.insertContentAt(12, '늘 '))
        expect(copied.getText()).toContain('늘 ')
        await act(async () => copied.commands.insertContentAt(1, '꼭 '))
        expect(editor.getText()).toContain('꼭 ')
        expect(listTypes(editor.getJSON().content)).toEqual(['paragraph', 'syncedBlock', 'paragraph', 'syncedBlock'])
    })

    test('글 도구는 커서가 있는 쪽의 글을 바꾼다', async () => {
        await start('/app/p/week', { rules: RULES, week: [paragraph('이번 주', 'w-1'), copyOf('rules', 's-1')] })
        const editor = await findBody()
        const copied = await findCopied()
        await act(async () => copied.commands.setTextSelection({ from: 1, to: 4 }))
        await act(async () => fireEvent.focus(copied.view.dom))
        const toolbar = await within(body()).findByRole('toolbar', { name: '글 도구' })
        await press(within(toolbar).getByRole('button', { name: '굵게' }))
        expect(copied.isActive('bold')).toBe(true)
        expect(editor.getHTML()).not.toContain('<strong>')
    })

    test('글을 모두 지워도 쓸 줄이 남는다', async () => {
        const hub = await start('/app/p/week', { rules: RULES, week: [copyOf('rules', 's-1')] })
        const copied = await findCopied()
        await act(async () => copied.chain().selectAll().deleteSelection().run())
        expect(listTypes(copied.getJSON().content)).toEqual(['paragraph'])
        await waitFor(() => expect(listTypes(hub.getBody('rules').content?.[1]?.content)).toEqual(['paragraph']), { timeout: 3000 })
    })

    test('연결을 끊으면 글이 새 줄로 남고 원본은 그대로다', async () => {
        const hub = await start('/app/p/week', { rules: RULES, week: [copyOf('rules', 's-1')] })
        const editor = await findBody()
        await findCopied()
        await choose('연결을 끊고 글로 남기기')
        const { content = [] } = editor.getJSON()
        expect(listTypes(content)).toEqual(['paragraph', 'paragraph'])
        expect(content.map(({ attrs }) => attrs?.id)).not.toContain('s-1-1')
        expect(listTypes(hub.getBody('rules').content)).toEqual(['paragraph', 'syncedBlock', 'paragraph'])
    })

    test('원본이 없으면 그렇게 알리고, 지울 수 있다', async () => {
        await start('/app/p/week', { rules: RULES, week: [paragraph('이번 주', 'w-1'), copyOf('rules', 'none')] })
        const editor = await findBody()
        expect(await within(body()).findByText('원본이 없습니다. 지웠거나 동기화를 풀었습니다.')).toBeDefined()
        await choose('지우기')
        expect(listTypes(editor.getJSON().content)).toEqual(['paragraph'])
    })

    test('원본 메모가 휴지통에 있으면 읽기만 한다', async () => {
        await start('/app/p/week', { old: [original('s-9', [paragraph('옛 규칙', 's-9-1')])], week: [copyOf('old', 's-9')] })
        expect((await findText('동기화 블록의 글: 지난 규칙')).isEditable).toBe(false)
    })

    test('원본 안의 다른 복사본은 이름만 보인다', async () => {
        await start('/app/p/week', {
            rules: [original('s-1', [paragraph('규칙', 's-1-1'), copyOf('week', 's-2')])],
            week: [original('s-2', [paragraph('이번 주', 's-2-1'), copyOf('rules', 's-1')])],
        })
        const copied = await findCopied()
        expect(await within(copied.view.dom).findByRole('link', { name: '동기화 블록: 주간 회의' })).toBeDefined()
    })
})

describe('동기화 블록 만들기', () => {
    test('/ 메뉴로 만들고, 그 안에서는 다시 만들지 않는다', async () => {
        await start('/app/p/week', { week: [paragraph('이번 주', 'w-1')] })
        const editor = await findBody()
        await act(async () => editor.commands.focus('end'))
        await act(async () => editor.chain().splitBlock().insertContent('/동기화').run())
        await press(await screen.findByRole('option', { name: '동기화 블록' }))
        const { content = [] } = editor.getJSON()
        expect(listTypes(content)).toEqual(['paragraph', 'syncedBlock'])
        expect(typeof content[1]?.attrs?.id).toBe('string')

        await act(async () => editor.commands.insertContent('/동기화'))
        expect(screen.queryAllByRole('option').length).toBe(0)
    })

    test('복사해서 다른 메모에 붙인다', async () => {
        await start('/app/p/rules', { rules: RULES, week: [paragraph('이번 주', 'w-1')] })
        await findBody()
        const written = new Map<string, string>()
        const execCommand = () => {
            const event = createEvent.copy(document.body)
            Object.defineProperty(event, 'clipboardData', { value: { setData: (type: string, value: string) => written.set(type, value) } })
            return document.body.dispatchEvent(event)
        }
        Object.defineProperty(document, 'execCommand', { configurable: true, value: execCommand })
        await choose('복사해서 다른 곳에 붙이기')
        expect(written.get('text/plain')).toEndWith('/app/p/rules?in=all')

        await press(screen.getAllByRole('link', { name: /주간 회의/ })[0]!)
        await waitFor(() => expect(window.location.pathname).toBe('/app/p/week'))
        const editor = await findBody()
        await act(async () => editor.commands.focus('end'))
        await act(async () => void editor.view.pasteHTML(written.get('text/html') ?? ''))
        const block = editor.getJSON().content.find(({ type }) => type === 'syncedBlock')
        expect(block?.attrs).toMatchObject({ sourcePageId: 'rules', sourceBlockId: 's-1' })
        expect(block?.content).toBeUndefined()
        expect((await findCopied()).getText()).toContain('10분 전에 모인다')
    })

    test('동기화를 풀면 글만 남는다', async () => {
        await start('/app/p/rules', { rules: RULES })
        const editor = await findBody()
        await choose('동기화 풀기')
        expect(listTypes(editor.getJSON().content)).toEqual(['paragraph', 'paragraph', 'paragraph', 'paragraph'])
    })
})
