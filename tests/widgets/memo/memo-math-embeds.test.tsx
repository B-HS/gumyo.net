import { afterEach, beforeEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import type { Editor, JSONContent } from '@tiptap/core'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { SetLocaleContext } from '@shared/i18n/use-set-locale'
import memoKo from '@shared/memo/messages/ko.json'
import { createMemoFolder, createMemoPage } from '@tests/support/create-memo-page'
import { setUpFakeAppleMaps } from '@tests/support/fake-apple-maps'
import { fakeIntersectionObserver } from '@tests/support/fake-intersection-observer'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeMemoHub } from '@tests/support/fake-memo-hub'
import { mockMemoNavigation } from '@tests/support/memo-navigation'
import { mockNextIntl } from '@tests/support/next-intl'

fakeIntersectionObserver({ isAlwaysVisible: true })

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
const PLAN: JSONContent[] = [paragraph('수요일에 배포한다')]
const PATIENCE = { timeout: 10_000 }

const body = () => screen.getByRole('region', { name: '메모 본문' })
const press = (element: HTMLElement) => act(async () => fireEvent.click(element))

const start = async (
    path: string,
    bodies: Record<string, JSONContent[]> = { plan: PLAN },
    answer?: Parameters<typeof setUpFakeMemoHub>[0]['answer'],
    mapsToken: string | null = null,
) => {
    window.history.replaceState(null, '', path)
    const hub = setUpFakeMemoHub({ pages: PAGES, bodies, answer, mapsToken })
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
const change = (element: HTMLElement, value: string) => act(async () => fireEvent.change(element, { target: { value } }))
const form = () => document.querySelector<HTMLElement>('[data-slot=embed-form]') ?? document.body
const readBody = (hub: Awaited<ReturnType<typeof start>>) => JSON.stringify(hub.getBody('plan').content)
const openAtEnd = async (bodies?: Record<string, JSONContent[]>) => {
    const hub = await start('/app/p/plan', bodies)
    const editor = await findEditor()
    await act(async () => editor.commands.focus('end'))
    return { hub, editor }
}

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

test('/수식 으로 수식을 넣고 LaTeX 로 쓴다', async () => {
    const { hub, editor } = await openAtEnd()
    await write(editor, ' /수식')
    await typeKey(editor, 'Enter')
    const field = await screen.findByRole('textbox', { name: 'LaTeX' })
    await change(field, 'E = mc^2')
    await act(async () => fireEvent.keyDown(field, { key: 'Enter' }))

    await waitFor(() => expect(readBody(hub)).toContain('"latex":"E = mc^2"'), PATIENCE)
    await waitFor(() => expect(editor.view.dom.querySelector('.katex-display')).not.toBeNull(), PATIENCE)
    expect(screen.queryByRole('textbox', { name: 'LaTeX' }) === null).toBe(true)
    await write(editor, '다음')
    expect(editor.getText()).toContain('다음')
    expect(editor.view.dom.querySelector('.katex-display') === null).toBe(false)
})

test('비워 둔 수식은 남지 않는다', async () => {
    const { editor } = await openAtEnd()
    await write(editor, ' /수식')
    await typeKey(editor, 'Enter')
    const field = await screen.findByRole('textbox', { name: 'LaTeX' })
    await act(async () => fireEvent.keyDown(field, { key: 'Escape' }))
    await waitFor(() => expect(JSON.stringify(editor.getJSON())).not.toContain('blockMath'))
})

test('$$ 사이에 쓴 것은 줄 안의 수식이 되고, 값은 그대로 둔다', async () => {
    const { editor } = await openAtEnd()
    await write(editor, ' $5와 $6, $$x^2$$')
    expect(editor.getText()).toContain('$5와 $6')
    expect(JSON.stringify(editor.getJSON())).toContain('{"type":"inlineMath","attrs":{"latex":"x^2"}}')
})

test('코드의 언어를 고르면 색이 나오고, 줄 바꾸기와 설명을 고친다', async () => {
    const { hub, editor } = await openAtEnd({
        plan: [{ type: 'codeBlock', attrs: { language: null }, content: [{ type: 'text', text: 'const a = 1' }] }],
    })
    await change(await screen.findByRole('combobox', { name: '코드의 언어' }), 'typescript')
    await waitFor(() => expect(editor.view.dom.querySelector('.hljs-keyword')?.textContent).toBe('const'), PATIENCE)
    await press(screen.getByRole('button', { name: '긴 줄 바꾸기' }))
    await press(screen.getByRole('button', { name: '설명 쓰기' }))
    const caption = await screen.findByRole('textbox', { name: '설명' })
    await act(async () => {
        fireEvent.change(caption, { target: { value: '첫 줄' } })
        fireEvent.blur(caption)
    })
    await waitFor(
        () => expect(hub.getBody('plan').content?.[0]?.attrs).toMatchObject({ language: 'typescript', isWrapped: true, caption: '첫 줄' }),
        PATIENCE,
    )
    await act(async () => editor.commands.insertContentAt(editor.state.doc.content.size - 1, '2'))
    expect(editor.view.dom.querySelector('.hljs-number')?.textContent).toBe('12')
})

test('Mermaid 코드는 그림으로 보이고 코드를 가릴 수 있다', async () => {
    const { editor } = await openAtEnd({
        plan: [{ type: 'codeBlock', attrs: { language: 'mermaid' }, content: [{ type: 'text', text: 'flowchart LR\n A[시안]-->B[배포]' }] }],
    })
    const diagram = await screen.findByRole('img', { name: '다이어그램' }, PATIENCE)
    expect(diagram.textContent).toContain('시안')
    await press(screen.getByRole('button', { name: '코드 가리기' }))
    expect(editor.view.dom.querySelector('pre')?.closest('.hidden')).not.toBeNull()
})

test('붙인 유튜브 주소를 화면으로 넣고 북마크로 바꾼다', async () => {
    const { hub, editor } = await openAtEnd({ plan: [{ type: 'paragraph' }] })
    await paste(editor, 'https://youtu.be/dQw4w9WgXcQ?t=1m5s')
    await press(await screen.findByRole('option', { name: '화면으로 넣기' }))
    const frame = await waitFor(() => editor.view.dom.querySelector('iframe') ?? expect.unreachable())
    expect(frame.getAttribute('src')).toBe('https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?start=65')
    expect(frame.getAttribute('sandbox')).not.toContain('allow-top-navigation')
    await act(async () => fireEvent.keyDown(screen.getByRole('slider', { name: '높이 바꾸기' }), { key: 'ArrowDown' }))
    await waitFor(() => expect(readBody(hub)).toContain('"height":80'), PATIENCE)

    await openMenu(screen.getByRole('button', { name: 'YouTube 메뉴' }))
    await press(await screen.findByRole('menuitem', { name: '북마크로 바꾸기' }))
    await waitFor(() => expect(readBody(hub)).toContain('"type":"bookmark"'), PATIENCE)
    expect(editor.view.dom.querySelector('iframe') === null).toBe(true)
})

test('/임베드 는 펼칠 수 없는 주소를 알려 준다', async () => {
    const { hub, editor } = await openAtEnd()
    await write(editor, ' /임베드')
    await typeKey(editor, 'Enter')
    const field = await screen.findByRole('textbox', { name: '넣을 화면의 주소' })
    await change(field, 'https://example.com/a')
    await press(within(form()).getByRole('button', { name: '넣기' }))
    expect(screen.getByRole('alert').textContent).toContain('펼칠 수 없습니다')
    await change(field, 'https://vimeo.com/76979871')
    await press(within(form()).getByRole('button', { name: '넣기' }))
    await waitFor(() => expect(readBody(hub)).toContain('"url":"https://vimeo.com/76979871"'), PATIENCE)
})

test('/지도 로 장소를 고르고 이름을 고친다', async () => {
    const { hub, editor } = await openAtEnd()
    await write(editor, ' /지도')
    await typeKey(editor, 'Enter')
    const form = await screen.findByRole('dialog', { name: '장소 고르기' })
    expect(within(form).queryByRole('textbox', { name: '주소' })).toBeNull()
    await change(within(form).getByRole('textbox', { name: '자리' }), '37.5665, 126.978')
    await change(within(form).getByRole('textbox', { name: '이름' }), '시청')
    await press(within(form).getByRole('button', { name: '마치기' }))
    await waitFor(
        () =>
            expect(hub.getBody('plan').content?.find(({ type }) => type === 'map')?.attrs).toMatchObject({
                latitude: 37.5665,
                longitude: 126.978,
                name: '시청',
            }),
        PATIENCE,
    )
    expect(screen.getByRole('link', { name: '시청, 지도에서 열기' }).getAttribute('href')).toBe(
        'https://maps.apple.com/?ll=37.5665%2C126.978&q=%EC%8B%9C%EC%B2%AD',
    )
    await press(screen.getByRole('button', { name: '장소 바꾸기' }))
    expect(within(await screen.findByRole('dialog', { name: '장소 고르기' })).getByDisplayValue('시청')).toBeDefined()
})

test('찾은 장소의 지도는 번호로 찾아오고, 지도를 누르면 그 자리로 바꾼다', async () => {
    const { lookedUp } = setUpFakeAppleMaps({
        바다: [{ id: 'I1', name: '애월 바다', formattedAddress: '제주시 애월읍', coordinate: { latitude: 33.46, longitude: 126.31 } }],
    })
    const map = { type: 'map', attrs: { id: 'map-1', placeId: 'I1', name: '바다' } }
    const lost = { type: 'map', attrs: { id: 'map-2', placeId: 'I2', name: '사라진 곳' } }
    const hub = await start('/app/p/plan', { plan: [...PLAN, map, lost] }, undefined, 'the-token')
    expect(await screen.findByRole('application', { name: '바다' }, PATIENCE)).toBeDefined()
    expect(await screen.findByText('이 장소를 Apple 지도에서 가져오지 못했습니다.', undefined, PATIENCE)).toBeDefined()
    expect(lookedUp.toSorted()).toEqual(['I1', 'I2'])
    expect(screen.getByRole('link', { name: '바다, 지도에서 열기' }).getAttribute('href')).toBe('https://maps.apple.com/place?place-id=I1')

    await press(screen.getAllByRole('button', { name: '장소 바꾸기' })[0]!)
    const form = await screen.findByRole('dialog', { name: '장소 고르기' })
    expect(within(form).getByText('애월 바다')).toBeDefined()
    await change(within(form).getByRole('textbox', { name: '자리' }), '33.3, 126.2')
    await press(within(form).getByRole('button', { name: '마치기' }))
    const readMap = () => hub.getBody('plan').content?.find(({ type }) => type === 'map')?.attrs
    await waitFor(() => expect(readMap()).toMatchObject({ latitude: 33.3, longitude: 126.2, name: '바다' }), PATIENCE)
    expect(readMap()?.placeId ?? null).toBeNull()
    globalThis.mapkit = undefined
})

test('글의 방향을 고른다', async () => {
    const { hub, editor } = await openAtEnd()
    await press((await screen.findAllByRole('button', { name: '글 꾸미기' }))[0]!)
    await press(within(await screen.findByRole('dialog', { name: '글 꾸미기' })).getByRole('radio', { name: '오른쪽에서 왼쪽' }))
    expect(editor.view.dom.querySelector('p')?.getAttribute('dir')).toBe('rtl')
    await waitFor(() => expect(hub.getBody('plan').content?.[0]?.attrs).toMatchObject({ dir: 'rtl' }), PATIENCE)
})
