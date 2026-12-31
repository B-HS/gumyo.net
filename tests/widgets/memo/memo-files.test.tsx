import { afterEach, beforeEach, describe, expect, mock, spyOn, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import type { Editor, JSONContent } from '@tiptap/core'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { SetLocaleContext } from '@shared/i18n/use-set-locale'
import memoKo from '@shared/memo/messages/ko.json'
import { createMemoFile } from '@tests/support/create-memo-file'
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

const originalCreateImageBitmap = globalThis.createImageBitmap
const originalIntersectionObserver = globalThis.IntersectionObserver

const PAGES = [
    createMemoFolder({ id: 'notes', systemName: 'notes', title: '메모', position: 'a0' }),
    createMemoPage({ id: 'plan', title: '계획', parentId: 'notes' }),
    createMemoPage({ id: 'trip', title: '제주 3일', parentId: 'notes' }),
]
const FILES = [
    createMemoFile({ id: 'photo', kind: 'image', name: '바다.png', mimeType: 'image/png', width: 800, height: 600, pageIds: ['trip'] }),
    createMemoFile({ id: 'report', kind: 'pdf', name: '화면 흐름.pdf', mimeType: 'application/pdf', sizeBytes: 2_400_000, pageIds: ['trip'] }),
]
const TRIP: JSONContent[] = [
    { type: 'paragraph', content: [{ type: 'text', text: '첫날은 동쪽' }] },
    { type: 'image', attrs: { fileId: 'photo', caption: '숙소 앞' } },
    { type: 'file', attrs: { fileId: 'report', name: '화면 흐름.pdf' } },
    { type: 'bookmark', attrs: { url: 'https://example.com/hills', title: '한국의 산', description: '이름과 높이' } },
]
const EMPTY: JSONContent[] = [{ type: 'paragraph' }]

const body = () => screen.getByRole('region', { name: '메모 본문' })
const press = (element: HTMLElement) => act(async () => fireEvent.click(element))
const openMenu = async (name: string) => {
    await act(async () => fireEvent.keyDown(await screen.findByRole('button', { name }), { key: 'Enter' }))
    return screen.findByRole('menu')
}
const choose = async (menu: string, item: string) => press(within(await openMenu(menu)).getByText(item))

const start = async (path: string, bodies: Record<string, JSONContent[]> = { trip: TRIP, plan: EMPTY }) => {
    window.history.replaceState(null, '', path)
    const hub = setUpFakeMemoHub({ pages: PAGES, bodies, files: FILES })
    /** The IndexedDB of the tests cannot store the files of the DOM of the tests, so everything stays in the memory. */
    Reflect.deleteProperty(globalThis, 'indexedDB')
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

const paste = async (editor: Editor, ...files: File[]) => {
    const clipboardData = { files, types: ['Files'], getData: () => '' }
    await act(async () => {
        editor.commands.focus('end')
        fireEvent.paste(editor.view.dom, { clipboardData })
    })
}

const findBlock = (editor: Editor, type: string) => editor.getJSON().content.find((block) => block.type === type)

beforeEach(() => {
    window.innerWidth = 1440
    spyOn(console, 'error').mockImplementation(() => undefined)
    Object.assign(globalThis, {
        createImageBitmap: async () => ({ width: 640, height: 480, close: () => undefined }),
        IntersectionObserver: undefined,
    })
})

afterEach(() => {
    cleanup()
    window.localStorage.clear()
    mock.restore()
    Object.assign(globalThis, { createImageBitmap: originalCreateImageBitmap, IntersectionObserver: originalIntersectionObserver })
})

/** Lets the canvases of the tests take in a picture and give one back. */
const setUpPictures = () => {
    Object.defineProperty(HTMLImageElement.prototype, 'naturalWidth', { configurable: true, get: () => 800 })
    Object.defineProperty(HTMLImageElement.prototype, 'naturalHeight', { configurable: true, get: () => 600 })
    Object.assign(HTMLImageElement.prototype, { decode: async () => undefined })
    const sizes: (readonly [number, number])[] = []
    spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(function (this: HTMLCanvasElement, callback, type) {
        sizes.push([this.width, this.height])
        callback(new Blob(['cut'], { type }))
    })
    return sizes
}

describe('사진 고치기', () => {
    test('돌려서 저장하면 새 파일이 되고 설명은 남는다', async () => {
        const sizes = setUpPictures()
        const hub = await start('/app/p/trip')
        const editor = await findEditor()
        await within(body()).findByRole('img', { name: '숙소 앞' })
        await choose('숙소 앞 메뉴', '자르기, 돌리기')
        const dialog = within(await screen.findByRole('dialog', { name: '자르기, 돌리기' }))
        await press(dialog.getByRole('button', { name: '오른쪽으로 돌리기' }))
        await press(dialog.getByRole('radio', { name: '1:1' }))
        await press(dialog.getByRole('button', { name: '저장' }))

        await waitFor(() => expect(findBlock(editor, 'image')?.attrs?.fileId).not.toBe('photo'))
        const { fileId, caption } = findBlock(editor, 'image')?.attrs ?? {}
        expect(caption).toBe('숙소 앞')
        expect(sizes).toEqual([[600, 600]])
        await waitFor(() => expect(hub.files.get(fileId)).toMatchObject({ kind: 'image', name: '바다.png' }))
    })

    test('모든 사진을 한 번에 같은 크기로 바꾼다', async () => {
        const picture = (width: number | null) => ({ type: 'image', attrs: { fileId: 'photo', caption: `${width}`, width } })
        await start('/app/p/trip', { trip: [picture(0.5), picture(null), picture(1)] })
        const editor = await findEditor()
        await within(body()).findByRole('img', { name: '0.5' })
        await choose('0.5 메뉴', '모든 사진을 50%로')
        expect(editor.getJSON().content.flatMap(({ type, attrs }) => (type === 'image' ? [attrs?.width] : []))).toEqual([0.5, 0.5, 0.5])
    })
})

describe('본문의 첨부', () => {
    test('사진과 파일과 북마크가 보인다', async () => {
        await start('/app/p/trip')
        const picture = await within(body()).findByRole('img', { name: '숙소 앞' })
        expect(picture.getAttribute('src')).toStartWith('blob:')
        const file = await within(body()).findByRole('link', { name: /화면 흐름\.pdf/ })
        expect(file.textContent).toContain('2.3')
        const bookmark = within(body()).getByRole('link', { name: /한국의 산/ })
        expect(bookmark.getAttribute('href')).toBe('https://example.com/hills')
        expect(bookmark.getAttribute('rel')).toContain('noreferrer')
        expect(within(bookmark).queryByRole('img')).toBeNull()
    })

    test('붙여 넣은 사진이 바로 보이고 hub 로 간다', async () => {
        const hub = await start('/app/p/plan')
        const editor = await findEditor()
        await paste(editor, new File(['pixels'], '새 사진.png', { type: 'image/png' }))

        expect(await within(body()).findByRole('img', { name: '새 사진.png' })).toBeDefined()
        const id: string = findBlock(editor, 'image')?.attrs?.fileId
        await waitFor(() => expect(hub.files.get(id)).toMatchObject({ kind: 'image', name: '새 사진.png', width: 640, height: 480 }))
        expect(editor.getJSON().content.at(-1)?.type).toBe('paragraph')
    })

    test('연결이 없어도 넣을 수 있고, 연결되면 올라간다', async () => {
        const hub = await start('/app/p/plan')
        const editor = await findEditor()
        hub.setOffline(true)
        await paste(editor, new File(['words'], '메모.txt', { type: 'text/plain' }))
        expect(await within(body()).findByText('메모.txt')).toBeDefined()
        expect(await within(body()).findByText(/올릴 차례를 기다리는 중|이 기기에만 있음/)).toBeDefined()

        hub.setOffline(false)
        await act(async () => window.dispatchEvent(new Event('online')))
        await waitFor(() => expect(hub.files.has(findBlock(editor, 'file')?.attrs?.fileId)).toBe(true), { timeout: 3000 })
        await waitFor(() => expect(within(body()).queryByText(/기다리는 중|이 기기에만/)).toBeNull())
    })

    test('올리지 못한 까닭을 말하고 다시 할 수 있다', async () => {
        const hub = await start('/app/p/plan')
        const editor = await findEditor()
        hub.setFileRefusal('DRIVE_QUOTA_EXCEEDED')
        await paste(editor, new File(['words'], '메모.txt', { type: 'text/plain' }))
        expect((await within(body()).findByRole('alert')).textContent).toContain('저장 공간이 모자라')

        hub.setFileRefusal(null)
        await press(within(body()).getByRole('button', { name: '다시 시도' }))
        await waitFor(() => expect(within(body()).queryByRole('alert')).toBeNull())
    })

    test('사진의 너비와 자리와 설명을 바꾼다', async () => {
        await start('/app/p/trip')
        const editor = await findEditor()
        await choose('숙소 앞 메뉴', '크기 50%')
        await choose('숙소 앞 메뉴', '가운데에 두기')
        expect(findBlock(editor, 'image')?.attrs).toMatchObject({ width: 0.5, align: 'center' })

        const slider = within(body()).getByRole('slider', { name: '크기: 숙소 앞' })
        await act(async () => fireEvent.keyDown(slider, { key: 'ArrowRight' }))
        expect(findBlock(editor, 'image')?.attrs?.width).toBeCloseTo(0.55)

        await press(within(body()).getByRole('button', { name: '설명 고치기: 숙소 앞' }))
        const caption = within(body()).getByRole('textbox', { name: '설명' })
        await act(async () => fireEvent.blur(caption, { target: { value: '둘째 날' } }))
        expect(findBlock(editor, 'image')?.attrs?.caption).toBe('둘째 날')
    })

    test('파일의 이름을 바꾸면 hub 도 안다', async () => {
        const hub = await start('/app/p/trip')
        const editor = await findEditor()
        await within(body()).findByRole('link', { name: /화면 흐름\.pdf/ })
        await choose('화면 흐름.pdf 메뉴', '이름 바꾸기')
        const dialog = await screen.findByRole('dialog')
        await act(async () => fireEvent.change(within(dialog).getByRole('textbox'), { target: { value: '흐름.pdf' } }))
        await press(within(dialog).getByRole('button', { name: '바꾸기' }))
        expect(findBlock(editor, 'file')?.attrs?.name).toBe('흐름.pdf')
        await waitFor(() => expect(hub.files.get('report')?.name).toBe('흐름.pdf'))
    })

    test('북마크는 주소의 제목과 설명을 담는다', async () => {
        await start('/app/p/plan')
        const editor = await findEditor()
        await act(async () => {
            editor.commands.focus('end')
            editor.view.dispatch(editor.state.tr.insertText('/북마크'))
        })
        await press(await screen.findByRole('option', { name: '북마크' }))
        const dialog = await screen.findByRole('dialog')
        const field = within(dialog).getByRole('textbox')
        await act(async () => fireEvent.change(field, { target: { value: 'javascript:alert(1)' } }))
        await press(within(dialog).getByRole('button', { name: '넣기' }))
        expect(findBlock(editor, 'bookmark')).toBeUndefined()

        await act(async () => fireEvent.change(field, { target: { value: 'https://example.com/hills' } }))
        await press(within(dialog).getByRole('button', { name: '넣기' }))
        await waitFor(() =>
            expect(findBlock(editor, 'bookmark')?.attrs).toMatchObject({
                url: 'https://example.com/hills',
                title: '한국의 산',
                description: '이름과 높이',
            }),
        )
    })
})

describe('첨부 모아 보기', () => {
    const pane = () => screen.getByRole('region', { name: '첨부' })

    test('모든 메모의 첨부를 모으고 종류로 거른다', async () => {
        await start('/app/files')
        expect(await within(pane()).findByRole('link', { name: /바다\.png/ })).toBeDefined()
        expect(within(pane()).getByText('항목 2개')).toBeDefined()

        await press(within(pane()).getByRole('button', { name: 'PDF' }))
        expect(window.location.search).toBe('?kind=pdf')
        await waitFor(() => expect(within(pane()).queryByRole('link', { name: /바다\.png/ })).toBeNull())
        expect(within(pane()).getByRole('link', { name: /화면 흐름\.pdf/ })).toBeDefined()
    })

    test('누르면 그 파일이 있는 메모가 열리고 목록은 남는다', async () => {
        await start('/app/files')
        await press(await within(pane()).findByRole('link', { name: /바다\.png/ }))
        expect(window.location.pathname).toBe('/app/p/trip')
        expect(await within(body()).findByRole('img', { name: '숙소 앞' })).toBeDefined()
        expect(pane()).toBeDefined()
    })

    test('묻고 나서 모든 메모에서 지운다', async () => {
        const hub = await start('/app/files')
        await act(async () => fireEvent.contextMenu(await within(pane()).findByRole('link', { name: /바다\.png/ })))
        await press(within(await screen.findByRole('menu')).getByText('모든 메모에서 지우기'))
        const dialog = await screen.findByRole('alertdialog')
        expect(hub.files.has('photo')).toBe(true)
        expect(dialog.textContent).toContain('메모 1개의 본문에서 사라집니다')
        await press(within(dialog).getAllByRole('button').at(-1)!)
        await waitFor(() => expect(hub.files.has('photo')).toBe(false))
        await waitFor(() => expect(within(pane()).queryByRole('link', { name: /바다\.png/ })).toBeNull())
    })
})
