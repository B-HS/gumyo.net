import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import type { Editor, JSONContent } from '@tiptap/core'
import * as Y from 'yjs'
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

const text = (value: string, ...marks: string[]) => ({ type: 'text', text: value, marks: marks.map((type) => ({ type })) })
const paragraph = (value: string) => ({ type: 'paragraph', content: [text(value)] })
const heading = (level: number, value: string, id: string) => ({ type: 'heading', attrs: { level, id }, content: [text(value)] })
const task = (value: string, checked: boolean) => ({ type: 'taskItem', attrs: { checked }, content: [paragraph(value)] })

const PAGES = [
    createMemoFolder({ id: 'notes', systemName: 'notes', title: '메모', position: 'a0' }),
    createMemoPage({ id: 'plan', title: '계획', parentId: 'notes' }),
    createMemoPage({ id: 'trip', title: '제주 3일', parentId: 'notes' }),
    createMemoPage({ id: 'gone', title: '지운 것', parentId: 'notes', trashedAt: '2026-12-28T00:00:00.000Z', trashRootId: 'gone' }),
]
const PLAN: JSONContent[] = [
    heading(1, '할 일', 'h-todo'),
    { type: 'taskList', content: [task('초안 쓰기', true), task('보내기', false)] },
    heading(1, '정한 것', 'h-done'),
    paragraph('금요일에 다시 본다'),
    { type: 'childPage', attrs: { pageId: 'trip' } },
    { type: 'image', attrs: { caption: '지도' } },
]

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
const pressKey = (editor: Editor, init: KeyboardEventInit) => act(async () => fireEvent.keyDown(editor.view.dom, init))
const describeBody = (content: JSONContent[] = []) => content.map(({ type, content: children = [] }) => [type, children.length])

beforeEach(() => {
    window.innerWidth = 1440
})

afterEach(() => {
    cleanup()
    window.localStorage.clear()
    Reflect.deleteProperty(globalThis, 'indexedDB')
})

test('메모를 열면 본문과 글 도구, 글자 수가 보인다', async () => {
    await start('/app/p/plan')
    await findEditor()

    expect(within(body()).getByRole('heading', { name: '할 일' })).toBeDefined()
    expect(within(body()).getByRole('checkbox', { name: '끝냄: 초안 쓰기' }).getAttribute('aria-checked')).toBe('true')
    expect(within(body()).getByRole('link', { name: '제주 3일' }).getAttribute('href')).toBe('/app/p/trip?in=all')
    expect(within(body()).getByText('지도')).toBeDefined()
    expect(await within(body()).findByRole('toolbar', { name: '글 도구' })).toBeDefined()
    expect((await within(body()).findByText('글자')).parentElement?.textContent).toBe('글자 25자')
})

test('쓴 글이 hub 로 간다', async () => {
    const hub = await start('/app/p/trip')
    const editor = await findEditor()
    await act(async () => editor.commands.focus('end'))
    await write(editor, '첫날은 동쪽')
    await waitFor(() => expect(hub.getBody('trip').content?.[0]).toMatchObject({ type: 'paragraph', content: [{ text: '첫날은 동쪽' }] }), {
        timeout: 3000,
    })
    expect(typeof hub.getBody('trip').content?.[0]?.attrs?.id).toBe('string')
})

describe('줄의 처음에 적는 표시', () => {
    test.each([
        ['# ', 'heading'],
        ['[] ', 'taskList'],
        ['- ', 'bulletList'],
        ['1. ', 'orderedList'],
        ['" ', 'blockquote'],
        ['> ', 'details'],
        ['``` ', 'codeBlock'],
    ])('%s 는 %s 를 만든다', async (mark, type) => {
        await start('/app/p/trip')
        const editor = await findEditor()
        await act(async () => editor.commands.focus('end'))
        await write(editor, mark)
        expect(editor.getJSON().content[0]?.type).toBe(type)
    })
})

describe('/ 메뉴', () => {
    test('이름으로 골라 Enter 로 넣는다', async () => {
        await start('/app/p/trip')
        const editor = await findEditor()
        await act(async () => editor.commands.focus('end'))
        await write(editor, '/')
        expect((await screen.findByRole('listbox', { name: '블록 넣기' })).querySelectorAll('[role=option]').length).toBeGreaterThan(10)

        await write(editor, '표')
        expect(screen.getAllByRole('option').map(({ textContent }) => textContent)).toEqual(['표', '목록-'])
        await pressKey(editor, { key: 'Enter' })
        expect(editor.getJSON().content.some(({ type }) => type === 'table')).toBe(true)
        expect(editor.getText()).not.toContain('/')
        expect(screen.queryByRole('listbox')).toBeNull()
    })

    test('방향키로 고르고 Escape 로 닫는다', async () => {
        await start('/app/p/trip')
        const editor = await findEditor()
        await act(async () => editor.commands.focus('end'))
        await write(editor, '/')
        await pressKey(editor, { key: 'ArrowDown' })
        expect(screen.getByRole('option', { selected: true }).textContent).toContain('머리말')
        await pressKey(editor, { key: 'Escape' })
        expect(screen.queryByRole('listbox')).toBeNull()
    })
})

describe('고치기', () => {
    test('체크하면 hub 로 가고, 글의 자리는 그대로다', async () => {
        const hub = await start('/app/p/plan')
        await findEditor()
        await press(within(body()).getByRole('checkbox', { name: '끝냄: 보내기' }))
        expect(within(body()).getByRole('checkbox', { name: '끝냄: 보내기' }).getAttribute('aria-checked')).toBe('true')
        await waitFor(() => expect(hub.getBody('plan').content?.[1]?.content?.[1]?.attrs?.checked).toBe(true), { timeout: 3000 })
        expect(describeBody(hub.getBody('plan').content)).toEqual(describeBody(PLAN))
    })

    test('도구 막대로 서식을 바꾼다', async () => {
        await start('/app/p/plan')
        const editor = await findEditor()
        const toolbar = await within(body()).findByRole('toolbar', { name: '글 도구' })
        await act(async () => editor.commands.setTextSelection({ from: 1, to: 4 }))
        await press(within(toolbar).getByRole('button', { name: '굵게' }))
        expect(editor.isActive('bold')).toBe(true)
        expect(within(toolbar).getByRole('button', { name: '굵게' }).getAttribute('aria-pressed')).toBe('true')
    })

    test('줄을 키보드로 옮기고 복제한다', async () => {
        await start('/app/p/plan')
        const editor = await findEditor()
        await act(async () => editor.commands.focus(editor.state.doc.content.size - 4))
        await act(async () => editor.commands.setTextSelection(editor.state.doc.content.size - 5))
        await pressKey(editor, { key: 'ArrowUp', altKey: true })
        expect(editor.getJSON().content.map(({ type }) => type)).toEqual(['heading', 'taskList', 'paragraph', 'heading', 'childPage', 'image'])
        await pressKey(editor, { key: 'd', ctrlKey: true })
        expect(editor.getJSON().content.filter(({ type }) => type === 'paragraph')).toHaveLength(2)
    })

    test('제목 아래를 접으면 가려지고, 다시 열어도 접혀 있다', async () => {
        await start('/app/p/plan')
        const editor = await findEditor()
        await press(within(body()).getByRole('button', { name: '접기: 할 일' }))
        expect(editor.view.dom.querySelectorAll('.is-under-folded')).toHaveLength(1)
        expect(window.localStorage.getItem('memo-folded-headings')).toBe('["h-todo"]')
        await press(within(body()).getByRole('button', { name: '펼치기: 할 일' }))
        expect(editor.view.dom.querySelectorAll('.is-under-folded')).toHaveLength(0)
    })
})

describe('고칠 수 없을 때', () => {
    test('휴지통의 메모는 읽기만 한다', async () => {
        await start('/app/p/gone', { gone: PLAN })
        const editor = await findEditor()
        expect(editor.isEditable).toBe(false)
        expect(within(body()).getByRole<HTMLButtonElement>('checkbox', { name: '끝냄: 보내기' }).disabled).toBe(true)
        expect(within(body()).queryByRole('toolbar')).toBeNull()
    })

    test('hub 가 받지 않으면 알리고, 다시 보내거나 버린다', async () => {
        const hub = await start('/app/p/plan')
        await findEditor()
        hub.setRefusal('MEMO_INVALID_UPDATE')
        await press(within(body()).getByRole('checkbox', { name: '끝냄: 보내기' }))
        const notice = await within(body()).findByRole('alert', undefined, { timeout: 3000 })
        hub.setRefusal(null)
        await press(within(notice).getByRole('button', { name: '버리기' }))
        await waitFor(() => expect(within(body()).queryAllByRole('alert')).toHaveLength(0))
        expect((await within(body()).findByRole('checkbox', { name: '끝냄: 보내기' })).getAttribute('aria-checked')).toBe('false')
    })

    test('편집기가 모르는 새 내용이면 편집기를 열지 않고 새로 고치라고 한다', async () => {
        await start('/app/p/plan', { plan: PLAN }, 99)
        expect(await within(body()).findByRole('button', { name: '새로 고침' })).toBeDefined()
        expect(within(body()).queryByRole('textbox', { name: '메모 본문' })).toBeNull()
    })
})

test('제목에서 Enter 를 누르면 본문으로 간다', async () => {
    await start('/app/p/plan')
    const editor = await findEditor()
    const title = within(body()).getByRole('textbox', { name: '제목' })
    await act(async () => title.focus())
    await act(async () => fireEvent.keyDown(title, { key: 'Enter' }))
    await waitFor(() => expect(document.activeElement).toBe(editor.view.dom))
})

describe('다른 기기에서 고칠 때', () => {
    test('열어 둔 본문과 목록에 바로 보이고, 본문을 다시 받지 않는다', async () => {
        const hub = await start('/app/p/plan')
        const editor = await findEditor()
        await waitFor(() => expect([...hub.live.addresses].at(-1)?.searchParams.get('pages')).toBe('plan'))
        const readCount = hub.calls.filter(({ path }) => path.includes('/plan/document')).length

        await act(async () => {
            hub.writeElsewhere('plan', (content) => {
                const added = new Y.XmlElement('paragraph')
                added.insert(0, [new Y.XmlText('휴대전화에서')])
                content.insert(content.length, [added])
            })
        })
        expect(editor.getText()).toContain('휴대전화에서')
        expect(hub.calls.filter(({ path }) => path.includes('/plan/document'))).toHaveLength(readCount)
    })

    test('연결이 끊기면 이 기기에 저장했다고 알린다', async () => {
        const hub = await start('/app/p/plan')
        const editor = await findEditor()
        hub.setOffline(true)
        editor.commands.focus('end')
        await write(editor, '글')
        expect(await within(body()).findByText('오프라인, 이 기기에 저장함', {}, { timeout: 3000 })).toBeDefined()
    })
})

describe('태그', () => {
    const tagged = (value: string) => ({ type: 'paragraph', content: [text(value)] })

    test('#낱말 뒤에 빈칸을 적으면 태그가 되고, 목록과 사이드바에 바로 보인다', async () => {
        const hub = await start('/app/p/plan', { plan: [tagged('준비')] })
        const editor = await findEditor()
        editor.commands.focus('end')
        await write(editor, ' #여행 ')
        await act(async () => fireEvent.keyDown(editor.view.dom, { key: 'Escape' }))

        expect(await screen.findAllByRole('link', { name: /^여행/ })).not.toHaveLength(0)
        await waitFor(() => expect(JSON.stringify(hub.getBody('plan'))).toContain('"type":"tag","attrs":{"name":"여행"}'), { timeout: 3000 })
        expect(within(body()).getByRole('button', { name: '#여행' })).toBeDefined()
    })

    test('숫자만 있거나 코드 안이면 태그가 되지 않는다', async () => {
        await start('/app/p/plan', { plan: [{ type: 'codeBlock', content: [text('a')] }, tagged('준비')] })
        const editor = await findEditor()
        editor.commands.focus('end')
        await write(editor, ' #12 ')
        editor.commands.focus(2)
        await write(editor, ' #색 ')
        expect(JSON.stringify(editor.getJSON())).not.toContain('"tag"')
    })

    test('쓰던 태그를 골라 넣고, 다시 보통 글로 바꾼다', async () => {
        await start('/app/p/plan', { plan: [tagged('준비')] })
        const editor = await findEditor()
        editor.commands.focus('end')
        await write(editor, ' #회의 ')
        await write(editor, '#회')
        await waitFor(() => expect(screen.getAllByRole('option').map(({ textContent }) => textContent)).toEqual(['회의1', "'#회' 태그 만들기"]))
        await pressKey(editor, { key: 'Enter' })
        expect(within(body()).getAllByRole('button', { name: '#회의' })).toHaveLength(2)

        const [first] = within(body()).getAllByRole('button', { name: '#회의' })
        await act(async () => fireEvent.keyDown(first!, { key: 'Enter' }))
        await press(await screen.findByRole('menuitem', { name: '보통 글로 바꾸기' }))
        expect(within(body()).getAllByRole('button', { name: '#회의' })).toHaveLength(1)
        expect(editor.getText()).toContain('#회의')
    })
})

describe('줄 끝의 계산', () => {
    const readLines = (editor: Editor) => editor.getText({ blockSeparator: '|' })
    const findAnswer = () => document.querySelector('.memo-result')?.firstChild?.textContent

    const startWith = async (...lines: string[]) => {
        const hub = await start('/app/p/trip', { trip: lines.map(paragraph) })
        const editor = await findEditor()
        await act(async () => editor.commands.focus('end'))
        return { hub, editor }
    }

    test('답이 흐리게 보이고 Tab 으로 받는다', async () => {
        const { editor } = await startWith('18,000 + 6,400 + 3,100')
        expect(findAnswer()).toBeUndefined()
        await write(editor, ' =')
        expect(findAnswer()).toBe('27,500')
        expect(readLines(editor)).toBe('18,000 + 6,400 + 3,100 =')

        await pressKey(editor, { key: 'Tab' })
        expect(readLines(editor)).toBe('18,000 + 6,400 + 3,100 = 27,500')
        expect(findAnswer()).toBeUndefined()
    })

    test('위의 줄에서 값을 준 이름을 쓰고, Enter 는 답을 받고 줄을 바꾼다', async () => {
        const { editor } = await startWith('단가 = 1,500', '수량 = 2 + 1', '단가 * 수량')
        await write(editor, ' = ')
        await pressKey(editor, { key: 'Enter' })
        expect(readLines(editor)).toBe('단가 = 1,500|수량 = 2 + 1|단가 * 수량 = 4,500|')
    })

    test('답을 누르면 받는다', async () => {
        const { editor } = await startWith('2 + 3')
        await write(editor, '=')
        await act(async () => fireEvent.pointerDown(body().querySelector('.memo-result')!))
        expect(readLines(editor)).toBe('2 + 3= 5')
    })

    test('설정에서 끄면 나오지 않는다', async () => {
        const { hub, editor } = await startWith('2 + 3')
        await write(editor, ' =')
        expect(findAnswer()).toBe('5')
        await visitMemoScreen('/app/settings/writing')
        await press(within(await screen.findByRole('radiogroup', { name: '계산의 답' })).getByRole('radio', { name: '끄기' }))
        expect(hub.settingsChanges).toEqual([{ mathResults: 'off' }])
        await visitMemoScreen('/app/p/plan')
        await findEditor()
        await waitFor(() => expect(findAnswer()).toBeUndefined())
    })
})
