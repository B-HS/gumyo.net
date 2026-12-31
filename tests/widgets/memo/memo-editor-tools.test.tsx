import { afterEach, beforeEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import type { Editor, JSONContent } from '@tiptap/core'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { SetLocaleContext } from '@shared/i18n/use-set-locale'
import memoKo from '@shared/memo/messages/ko.json'
import articlePickerKo from '@shared/messages/article-picker/ko.json'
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
mockNextIntl({ ...memoKo, ...articlePickerKo })

const { MemoApp } = await import('@widgets/memo/memo-app/memo-app.client')

const paragraph = (value: string) => ({ type: 'paragraph', content: [{ type: 'text', text: value }] })
const heading = (level: number, value: string) => ({ type: 'heading', attrs: { level, id: value }, content: [{ type: 'text', text: value }] })

const PAGES = [
    createMemoFolder({ id: 'notes', systemName: 'notes', title: '메모', position: 'a0' }),
    createMemoFolder({ id: 'work', title: '업무', position: 'a1' }),
    createMemoPage({ id: 'plan', title: '계획', parentId: 'work' }),
    createMemoPage({ id: 'release', title: '배포 목록', parentId: 'work' }),
]
const PLAN: JSONContent[] = [paragraph('수요일에 배포한다')]
const PATIENCE = { timeout: 10_000 }

const body = () => screen.getByRole('region', { name: '메모 본문' })
const press = (element: HTMLElement) => act(async () => fireEvent.click(element))

const start = async (
    path: string,
    bodies: Record<string, JSONContent[]> = { plan: PLAN },
    answer?: Parameters<typeof setUpFakeMemoHub>[0]['answer'],
) => {
    window.history.replaceState(null, '', path)
    const hub = setUpFakeMemoHub({ pages: PAGES, bodies, answer })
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
const typeKey = (editor: Editor, key: string) => act(async () => fireEvent.keyDown(editor.view.dom, { key }))
const openMenu = (trigger: HTMLElement) => act(async () => fireEvent.keyDown(trigger, { key: 'Enter' }))
const readText = (editor: Editor) => editor.getText({ blockSeparator: ' ' }).trim().replace(/\s+/g, ' ')

const paste = (editor: Editor, text: string) =>
    act(async () => {
        const event = new Event('paste')
        Object.defineProperty(event, 'clipboardData', {
            value: { files: [], items: [], getData: (type: string) => (type === 'text/plain' ? text : '') },
        })
        editor.view.pasteText(text, event as ClipboardEvent)
    })

beforeEach(() => {
    window.innerWidth = 1440
})

afterEach(() => {
    cleanup()
    window.localStorage.clear()
    Reflect.deleteProperty(globalThis, 'indexedDB')
})

test('[[ 로 메모를 찾아 부른다', async () => {
    const hub = await start('/app/p/plan')
    const editor = await findEditor()
    await act(async () => editor.commands.focus('end'))
    await write(editor, ' [[배포')
    const list = await screen.findByRole('listbox', { name: '메모' })
    expect(
        within(list)
            .getAllByRole('option')
            .map(({ textContent }) => textContent),
    ).toEqual(['배포 목록', '새 메모 "배포"'])
    await typeKey(editor, 'Enter')

    expect(editor.view.dom.querySelector('a[href="/app/p/release"]')?.textContent).toContain('배포 목록')
    await waitFor(() => expect(JSON.stringify(hub.getBody('plan').content)).toContain('"pageId":"release"'), PATIENCE)
})

test('없는 이름은 새 메모로 만들어 부른다', async () => {
    const hub = await start('/app/p/plan')
    const editor = await findEditor()
    await act(async () => editor.commands.focus('end'))
    await write(editor, ' [[장보기')
    await press(await screen.findByRole('option', { name: '새 메모 "장보기"' }))
    const id = await waitFor(
        () => /\/app\/p\/([\w-]+)/.exec(editor.view.dom.querySelector('a[href^="/app/p/"]')?.getAttribute('href') ?? '')?.[1] ?? expect.unreachable(),
    )
    await waitFor(() => expect(hub.getPage(id)).toMatchObject({ title: '장보기', parentId: 'work' }), PATIENCE)
    expect(editor.getText()).not.toContain('[[')
})

test('빗금 메뉴로 내 trend 북마크를 카드로 넣는다', async () => {
    const hub = await start('/app/p/plan', { plan: PLAN }, ({ pathname }) => {
        if (pathname === '/api/trender/bookmarks')
            return Response.json({
                success: true,
                data: { articles: [{ id: 7, title: '새 기사', sourceValue: 'https://news.hada.io/rss/news', publishedAt: null }], nextCursor: null },
            })
        if (pathname !== '/api/trender/articles/7') return null
        return Response.json({
            success: true,
            data: { title: '새 기사', url: 'https://news.hada.io/topic?id=7', content: '<p>첫 문장이다.</p>' },
        })
    })
    const editor = await findEditor()
    await act(async () => editor.commands.focus('end'))
    await write(editor, ' /내북')
    await press(await screen.findByRole('option', { name: '내 북마크에서 인용하기' }))
    await press(await screen.findByRole('button', { name: /새 기사/ }))
    await waitFor(() => expect(screen.queryAllByRole('dialog')).toHaveLength(0))

    const card = await within(body()).findByRole('link', { name: /새 기사/ })
    expect([card.getAttribute('href'), card.textContent]).toEqual(['https://news.hada.io/topic?id=7', '새 기사첫 문장이다.news.hada.io/topic'])
    expect(readText(editor)).not.toContain('/내북')
    await waitFor(() => expect(JSON.stringify(hub.getBody('plan').content)).toContain('"description":"첫 문장이다."'), PATIENCE)
})

test('@ 로 날짜와 메모를 부른다', async () => {
    await start('/app/p/plan')
    const editor = await findEditor()
    await act(async () => editor.commands.focus('end'))
    await write(editor, ' @')
    const list = await screen.findByRole('listbox', { name: '사람, 날짜, 메모' })
    await press(within(list).getByRole('option', { name: /^오늘/ }))
    expect(editor.getJSON().content?.[0]?.content?.some(({ type }) => type === 'dateMention')).toBe(true)
})

test('주소의 블록으로 가고, 이 메모를 가리키는 곳은 펼칠 때 불러온다', async () => {
    const asked: string[] = []
    const scroll = mock()
    HTMLElement.prototype.scrollIntoView = scroll
    await start('/app/p/plan#second', { plan: [heading(1, 'first'), heading(1, 'second')] }, ({ pathname }) => {
        if (!pathname.endsWith('/backlinks')) return null
        asked.push(pathname)
        return Response.json({
            success: true,
            data: [{ pageId: 'release', title: '배포 목록', icon: null, blockId: 'row', text: '계획을 먼저 본다' }],
        })
    })
    await findEditor()
    await waitFor(() => expect(scroll).toHaveBeenCalled(), PATIENCE)
    expect(asked).toEqual([])
    const links = within(body()).getByRole('region', { name: '이 메모를 가리키는 곳' })
    await press(within(links).getByRole('button', { name: '이 메모를 가리키는 곳' }))
    const other = await within(links).findByRole('link', { name: /배포 목록.*계획을 먼저 본다/ })
    expect(other.getAttribute('href')).toBe('/app/p/release#row')
    expect(asked).toEqual(['/api/memo/pages/plan/backlinks'])
})

test('메모 안에서 찾고 바꾼다', async () => {
    const hub = await start('/app/p/plan', { plan: [paragraph('사과와 Apple, apple'), paragraph('사과')] })
    const editor = await findEditor()
    await act(async () => fireEvent.keyDown(editor.view.dom, { key: 'f', ctrlKey: true }))
    const bar = await screen.findByRole('search', { name: '메모 안에서 찾기' })
    const words = within(bar).getByRole('searchbox', { name: '찾을 말' })
    const count = () => within(bar).getByRole('status').textContent
    await act(async () => fireEvent.change(words, { target: { value: 'APPLE' } }))
    expect(count()).toContain('1/2')
    await press(within(bar).getByRole('button', { name: '대소문자 구분' }))
    expect(count()).toContain('없음')
    await press(within(bar).getByRole('button', { name: '대소문자 구분' }))
    await act(async () => fireEvent.change(words, { target: { value: '사과' } }))
    await act(async () => fireEvent.keyDown(words, { key: 'Enter' }))
    expect(count()).toContain('2/2')
    expect(editor.view.dom.querySelectorAll('.memo-match')).toHaveLength(2)

    await press(within(bar).getByRole('button', { name: '바꾸기 열기' }))
    await act(async () => fireEvent.change(within(bar).getByRole('textbox', { name: '바꿀 말' }), { target: { value: '배' } }))
    await press(within(bar).getByRole('button', { name: '바꾸기' }))
    expect(readText(editor)).toBe('사과와 Apple, apple 배')
    await press(within(bar).getByRole('button', { name: '모두 바꾸기' }))
    expect(readText(editor)).toBe('배와 Apple, apple 배')
    await act(async () => fireEvent.keyDown(words, { key: 'Escape' }))
    expect(screen.queryByRole('search', { name: '메모 안에서 찾기' })).toBeNull()
    expect(editor.view.dom.querySelectorAll('.memo-match')).toHaveLength(0)
    await waitFor(() => expect(JSON.stringify(hub.getBody('plan').content)).toContain('배와'), PATIENCE)
})

test('다른 메모의 이름과 태그에서도 찾고, 바꿀 때는 건드리지 않는다', async () => {
    const line = {
        type: 'paragraph',
        content: [
            { type: 'text', text: '배포 전에 ' },
            { type: 'pageMention', attrs: { pageId: 'release', blockId: null } },
            { type: 'text', text: '을 본다. 배포 끝 ' },
            { type: 'tag', attrs: { name: '배포' } },
        ],
    }
    await start('/app/p/plan', { plan: [line] })
    const editor = await findEditor()
    await act(async () => fireEvent.keyDown(editor.view.dom, { key: 'f', ctrlKey: true }))
    const bar = await screen.findByRole('search', { name: '메모 안에서 찾기' })
    const words = within(bar).getByRole('searchbox', { name: '찾을 말' })
    const count = () => within(bar).getByRole('status').textContent
    await act(async () => fireEvent.change(words, { target: { value: '배포 목록을' } }))
    expect(count()).toContain('1/1')
    await act(async () => fireEvent.change(words, { target: { value: '배포' } }))
    expect(count()).toContain('1/4')

    await press(within(bar).getByRole('button', { name: '바꾸기 열기' }))
    await act(async () => fireEvent.change(within(bar).getByRole('textbox', { name: '바꿀 말' }), { target: { value: '공개' } }))
    await press(within(bar).getByRole('button', { name: '바꾸기' }))
    expect(count()).toContain('1/3')
    await press(within(bar).getByRole('button', { name: '바꾸기' }))
    expect(count()).toContain('2/3')
    await press(within(bar).getByRole('button', { name: '모두 바꾸기' }))
    expect(count()).toContain('/2')
    const written = editor.getJSON().content?.[0]?.content ?? []
    expect(written.map((node) => ('text' in node ? node.text : node.type))).toEqual(['공개 전에 ', 'pageMention', '을 본다. 공개 끝 ', 'tag'])
})

test('붙인 주소를 제목이나 북마크로 바꾼다', async () => {
    await start('/app/p/plan', { plan: [paragraph('보기')] })
    const editor = await findEditor()
    await act(async () => editor.commands.focus('end'))
    await write(editor, ' ')
    await paste(editor, 'https://example.com/a')
    const list = await screen.findByRole('listbox', { name: '붙인 주소를 어떻게 둘지' })
    await press(within(list).getByRole('option', { name: '제목으로 바꾸기' }))
    await waitFor(() => expect(editor.view.dom.querySelector('a[href="https://example.com/a"]')?.textContent).toBe('한국의 산'), PATIENCE)

    await act(async () => editor.commands.focus('end'))
    await paste(editor, 'https://example.com/b')
    await press(await screen.findByRole('option', { name: '북마크' }))
    await waitFor(() => expect(editor.getJSON().content?.some(({ type }) => type === 'bookmark')).toBe(true), PATIENCE)

    await act(async () => editor.commands.focus('end'))
    await paste(editor, 'https://example.com/c')
    await screen.findByRole('listbox', { name: '붙인 주소를 어떻게 둘지' })
    await write(editor, 'x')
    expect(screen.queryByRole('listbox', { name: '붙인 주소를 어떻게 둘지' })).toBeNull()
    expect(editor.view.dom.querySelector('a[href="https://example.com/c"]')?.textContent).toBe('https://example.com/c')
})

test('Markdown 글을 붙이면 모양이 되고, Shift 를 누르고 붙이면 그대로 남는다', async () => {
    await start('/app/p/plan', { plan: [{ type: 'paragraph' }] })
    const editor = await findEditor()
    const text = '## 준비물\n\n- 물\n- **지도**\n\n| 이름 | 값 |\n| --- | --- |\n| 텐트 | 2 |'
    await act(async () => editor.commands.focus('end'))
    await paste(editor, text)
    await waitFor(
        () => expect(editor.getJSON().content?.map(({ type }) => type)).toEqual(expect.arrayContaining(['heading', 'bulletList', 'table'])),
        PATIENCE,
    )
    expect(editor.view.dom.querySelector('strong')?.textContent).toBe('지도')

    await act(async () => editor.commands.setContent({ type: 'doc', content: [{ type: 'paragraph' }] }))
    await act(async () => editor.commands.focus('end'))
    await act(async () => fireEvent.keyDown(editor.view.dom, { key: 'Shift' }))
    await paste(editor, '## 준비물')
    await act(async () => fireEvent.keyUp(editor.view.dom, { key: 'Shift' }))
    expect(editor.getJSON().content?.map(({ type }) => type)).toEqual(['paragraph'])
    expect(readText(editor)).toBe('## 준비물')
})

test('글 속의 날짜와 전화번호를 알아본다', async () => {
    await start('/app/p/plan', { plan: [paragraph('2027년 1월 5일에 010-1234-5678 로 전화')] })
    const editor = await findEditor()
    const parts = () => [...editor.view.dom.querySelectorAll('.memo-detected')].map(({ textContent }) => textContent)
    expect(parts()).toEqual(['2027년 1월 5일', '010-1234-5678'])
    const pressAt = (pos: number) =>
        act(async () => {
            editor.commands.setTextSelection(pos)
            editor.view.someProp('handleClick', (handle) => handle(editor.view, pos, new MouseEvent('click')))
        })
    await pressAt(20)
    const menu = await screen.findByRole('group', { name: '날짜와 전화번호' })
    expect(within(menu).getByRole('link', { name: '전화 걸기' }).getAttribute('href')).toBe('tel:01012345678')
    await pressAt(3)
    await press(within(await screen.findByRole('group', { name: '날짜와 전화번호' })).getByRole('button', { name: '날짜로 바꾸기' }))
    expect(editor.getJSON().content?.[0]?.content?.[0]).toMatchObject({ type: 'dateMention', attrs: { from: '2027-01-05' } })
    expect(screen.queryByRole('group', { name: '날짜와 전화번호' })).toBeNull()
})

test('하위 메모를 만들어 연다', async () => {
    const hub = await start('/app/p/plan')
    const editor = await findEditor()
    await act(async () => editor.commands.focus('end'))
    await write(editor, ' /하위메모')
    await press(await screen.findByRole('option', { name: '하위 메모' }))
    await waitFor(() => expect(window.location.pathname).not.toBe('/app/p/plan'), PATIENCE)
    const id = window.location.pathname.split('/').at(-1) ?? ''
    await waitFor(() => expect(hub.getPage(id)).toMatchObject({ parentId: 'plan', kind: 'page' }), PATIENCE)
    await waitFor(
        () =>
            expect(hub.getBody('plan').content).toContainEqual(
                expect.objectContaining({ type: 'childPage', attrs: expect.objectContaining({ pageId: id }) }),
            ),
        PATIENCE,
    )
})

test('태그로 바꾸기와 단축키를 설정에서 고른다', async () => {
    const hub = await start('/app/p/plan')
    await findEditor()
    await visitMemoScreen('/app/settings/writing')
    const pane = await screen.findByRole('region', { name: '글쓰기' })
    await press(await within(pane).findByRole('switch', { name: '띄어쓰면 태그로 바꾸기' }))
    await press(within(pane).getByRole('radio', { name: 'Notion' }))
    await waitFor(() => expect(hub.settingsChanges).toEqual([{ detectsTags: false }, { client: { shortcuts: 'notion' } }]), PATIENCE)
    await visitMemoScreen('/app/p/plan')
    const editor = await findEditor()
    await act(async () => editor.commands.focus('end'))
    await act(async () => fireEvent.keyDown(editor.view.dom, { key: '2', keyCode: 50, ctrlKey: true, altKey: true }))
    expect(editor.getJSON().content?.[0]).toMatchObject({ type: 'heading', attrs: { level: 2 } })
    await write(editor, ' #여행 ')
    expect(editor.getText()).toContain('#여행')
    expect(editor.view.dom.querySelector('[data-body-node=tag]')).toBeNull()
})

const cell = (value: string, type = 'tableCell') => ({ type, content: [paragraph(value)] })
const table = (...rows: string[][]) => ({
    type: 'table',
    content: rows.map((cells, index) => ({
        type: 'tableRow',
        content: cells.map((value) => cell(value, index === 0 ? 'tableHeader' : 'tableCell')),
    })),
})
const readRows = (editor: Editor) =>
    [...editor.view.dom.querySelectorAll('tr')].map((row) => [...row.querySelectorAll('td, th')].map(({ textContent }) => textContent))

test('표의 행과 열을 옮기고, 글과 표를 서로 바꾼다', async () => {
    await start('/app/p/plan', { plan: [table(['이름', '값'], ['가', '1'], ['나', '2'])] })
    const editor = await findEditor()
    const openTableMenu = async () => openMenu((await within(body()).findAllByRole('button', { name: '표' }))[0]!)
    const place = (text: string) => {
        const found = { pos: 0 }
        editor.state.doc.descendants((node, pos) => {
            if (node.isText && node.text === text) found.pos = pos
        })
        return found.pos
    }
    await act(async () => editor.commands.setTextSelection(place('나')))
    await openTableMenu()
    expect(screen.getByRole('menuitem', { name: '행을 아래로' }).getAttribute('aria-disabled')).toBe('true')
    await press(screen.getByRole('menuitem', { name: '행을 위로' }))
    expect(readRows(editor)).toEqual([
        ['이름', '값'],
        ['나', '2'],
        ['가', '1'],
    ])
    await openTableMenu()
    expect(screen.getByRole('menuitem', { name: '행을 위로' }).getAttribute('aria-disabled')).toBe('true')
    await press(screen.getByRole('menuitem', { name: '열을 오른쪽으로' }))
    expect(readRows(editor)[0]).toEqual(['값', '이름'])
    await openTableMenu()
    await press(screen.getByRole('menuitem', { name: '글로 바꾸기' }))
    expect(editor.state.doc.children.map(({ textContent }) => textContent)).toEqual(['값\t이름', '2\t나', '1\t가'])

    await act(async () => editor.commands.selectAll())
    await press((await within(body()).findAllByRole('button', { name: '고른 줄로 표 만들기' }))[0]!)
    expect(readRows(editor)).toEqual([
        ['값', '이름'],
        ['2', '나'],
        ['1', '가'],
    ])
})

test('Esc 로 블록을 고르고 여러 개를 한꺼번에 옮기고 지운다', async () => {
    await start('/app/p/plan', { plan: [paragraph('가'), paragraph('나'), paragraph('다')] })
    const editor = await findEditor()
    const typeWith = (key: string, options = {}) => act(async () => fireEvent.keyDown(editor.view.dom, { key, ...options }))
    const chosen = () => [...editor.view.dom.querySelectorAll('.is-chosen')].map(({ textContent }) => textContent)
    await act(async () => editor.commands.setTextSelection(1))
    await typeWith('Escape')
    expect(chosen()).toEqual(['가'])
    await typeWith('ArrowDown', { shiftKey: true })
    expect(chosen()).toEqual(['가', '나'])
    await typeWith('ArrowDown', { altKey: true })
    expect(readText(editor)).toBe('다 가 나')
    expect(chosen()).toEqual(['가', '나'])
    await typeWith('ArrowUp')
    expect(chosen()).toEqual(['가'])
    await typeWith('ArrowDown', { shiftKey: true })
    await typeWith('Backspace')
    expect(readText(editor)).toBe('다')
    await typeWith('Escape')
    await typeWith('Enter')
    expect(chosen()).toEqual([])
    expect(editor.state.selection.empty).toBe(true)
})

test('손잡이 메뉴에서 고른 블록을 다른 메모로 옮긴다', async () => {
    const moves: unknown[] = []
    await start(
        '/app/p/plan',
        { plan: ['가', '나'].map((text) => ({ ...paragraph(text), attrs: { id: `id-${text}` } })) },
        ({ pathname, body: sent }) => {
            if (!pathname.endsWith('/blocks/move')) return null
            moves.push([pathname, sent])
            return Response.json({ success: true, data: { blockIds: [] } })
        },
    )
    const editor = await findEditor()
    const [first] = editor.view.dom.querySelectorAll('p')
    editor.view.posAtCoords = () => ({ pos: 1, inside: 0, affinity: 1 })
    await act(async () => editor.commands.selectAll())
    await act(async () => fireEvent.pointerMove(first!, { pointerType: 'mouse', clientX: 10, clientY: 10 }))
    const handle = await screen.findByRole('button', { name: '줄 옮기기와 메뉴' })
    handle.setPointerCapture = () => undefined
    await act(async () => fireEvent.pointerDown(handle, { button: 0, clientY: 10 }))
    await act(async () => fireEvent.pointerUp(handle, { clientY: 10 }))
    await press(await screen.findByRole('menuitem', { name: '다른 메모로 옮기기' }))
    const dialog = await screen.findByRole('dialog', { name: '블록 옮기기' })
    expect(within(dialog).getByText('블록 2개를 고른 메모의 끝으로 옮깁니다.')).toBeTruthy()
    await press(within(dialog).getByRole('button', { name: /배포 목록/ }))
    await waitFor(
        () => expect(moves).toEqual([['/api/memo/pages/plan/blocks/move', { blockIds: ['id-가', 'id-나'], pageId: 'release', position: 'end' }]]),
        PATIENCE,
    )
    await waitFor(() => expect(screen.queryByRole('dialog', { name: '블록 옮기기' }) === null).toBe(true), PATIENCE)
})
