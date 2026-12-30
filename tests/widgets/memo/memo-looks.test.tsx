import { afterEach, beforeEach, expect, mock, spyOn, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { SetLocaleContext } from '@shared/i18n/use-set-locale'
import memoKo from '@shared/memo/messages/ko.json'
import { createMemoFolder, createMemoPage } from '@tests/support/create-memo-page'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeMemoHub } from '@tests/support/fake-memo-hub'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { mockMemoNavigation } from '@tests/support/memo-navigation'
import { mockNextIntl } from '@tests/support/next-intl'
import { visitMemoScreen } from '@tests/support/visit-memo-screen'

const USER = { id: 'user-1', name: '김하늘', email: 'sky@example.com', role: 'admin' }

mock.module('@entities/auth/auth-client', () => ({
    authClient: { signOut: mock(), getSession: async () => ({ data: { user: USER, permissions: {} }, error: null }) },
}))
mockMemoNavigation()
mockNextIntl(memoKo)

const toast = setUpFakeToast()
const { MemoApp } = await import('@widgets/memo/memo-app/memo-app.client')

const paragraph = (value: string) => ({ type: 'paragraph', content: [{ type: 'text', text: value }] })
const heading = (value: string) => ({ type: 'heading', attrs: { level: 1 }, content: [{ type: 'text', text: value }] })

const PAGES = [
    createMemoFolder({ id: 'notes', systemName: 'notes', title: '메모', position: 'a0' }),
    createMemoFolder({ id: 'work', title: '업무', position: 'a1', icon: { type: 'emoji', value: '\u{1F4BC}' } }),
    createMemoPage({ id: 'plan', title: '계획', parentId: 'work', style: { font: 'serif', other: 1 } }),
    createMemoPage({ id: 'read', title: '읽기만', parentId: 'work', isReadOnly: true, snippet: '고치지 못한다' }),
]
const PATIENCE = { timeout: 10_000 }

const list = () => screen.getByRole('region', { name: '메모 목록' })
const body = () => screen.getByRole('region', { name: '메모 본문' })
const paper = () => body().querySelector<HTMLElement>('[data-slot=page-paper]')
const press = (element: HTMLElement) => act(async () => fireEvent.click(element))
const openMenu = (trigger: HTMLElement) => act(async () => fireEvent.keyDown(trigger, { key: 'Enter' }))

const start = async (path = '/app/p/plan?in=work') => {
    window.history.replaceState(null, '', path)
    const hub = setUpFakeMemoHub({ pages: PAGES, bodies: { plan: [heading('첫째'), paragraph('수요일'), heading('둘째'), paragraph('목요일')] } })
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
    await within(list()).findByText('계획', undefined, PATIENCE)
    return hub
}

const openLook = async () => {
    await openMenu(await within(body()).findByRole('button', { name: '더 보기' }))
    await press(await screen.findByRole('menuitem', { name: '모양' }))
    return within(await screen.findByRole('dialog', { name: '모양' }))
}

beforeEach(() => {
    window.innerWidth = 1440
})

afterEach(() => {
    cleanup()
    window.localStorage.clear()
})

test('모양을 바꾸면 바로 보이고, 앱이 모르는 값은 그대로 보낸다', async () => {
    const hub = await start()
    expect(paper()?.dataset.pageFont).toBe('serif')
    const look = await openLook()
    await press(look.getByRole('radio', { name: '고정폭' }))
    await act(async () => fireEvent.change(look.getByRole('combobox', { name: '종이' }), { target: { value: 'grid' } }))
    await press(look.getByRole('switch', { name: '작은 글자' }))
    expect(paper()?.dataset.pageFont).toBe('mono')
    expect(paper()?.dataset.paper).toBe('grid')
    expect(paper()?.style.getPropertyValue('--memo-scale')).toBe('0.875')
    await waitFor(() => expect(hub.getPage('plan')?.style).toEqual({ font: 'mono', paper: 'grid', isSmall: true, other: 1 }), PATIENCE)
})

test('커버의 색을 고르고 뺀다', async () => {
    const hub = await start()
    const look = await openLook()
    await press(look.getByRole('radio', { name: '초록' }))
    await waitFor(() => expect(hub.getPage('plan')?.cover).toEqual({ type: 'color', color: 'green' }), PATIENCE)
    expect(body().querySelector('[data-slot=page-cover]') === null).toBe(false)
    await press(look.getByRole('button', { name: '커버 빼기' }))
    await waitFor(() => expect(hub.getPage('plan')?.cover).toBeNull(), PATIENCE)
})

test('확대와 배경은 이 기기에만 남는다', async () => {
    const hub = await start()
    const look = await openLook()
    await act(async () => fireEvent.keyDown(look.getByRole('slider', { name: '확대' }), { key: 'ArrowRight' }))
    await press(look.getByRole('radio', { name: '어둡게' }))
    expect(paper()?.style.getPropertyValue('--memo-scale')).toBe('1.1')
    expect(paper()?.dataset.theme).toBe('dark')
    expect(hub.sent).toHaveLength(0)
    await press(look.getByRole('button', { name: '원래 크기로' }))
    await press(look.getByRole('radio', { name: '앱과 같게' }))
    expect(window.localStorage.getItem('memo:page-view:plan')).toBeNull()
})

test('고칠 수 없는 메모에서는 이 기기의 모양만 바꾼다', async () => {
    await start('/app/p/read?in=work')
    const look = await openLook()
    expect(look.queryByRole('radio', { name: '고정폭' }) === null).toBe(true)
    expect(look.getByRole('slider', { name: '확대' })).toBeDefined()
})

test('아이콘을 고르면 제목과 목록에 보이고, 다른 이모지는 입력한다', async () => {
    const hub = await start()
    const look = await openLook()
    await press(look.getByRole('button', { name: '아이콘 고르기' }))
    const dialog = within(await screen.findByRole('dialog', { name: '아이콘' }))
    await press(dialog.getByRole('radio', { name: '기호' }))
    await press(dialog.getByRole('radio', { name: '파랑' }))
    await press(dialog.getByRole('button', { name: '목표' }))
    await waitFor(() => expect(hub.getPage('plan')?.icon).toEqual({ type: 'symbol', name: 'target', color: 'blue' }), PATIENCE)

    await press(await within(body()).findByRole('button', { name: '아이콘 고르기' }))
    const again = within(await screen.findByRole('dialog', { name: '아이콘' }))
    await press(again.getByRole('radio', { name: '이모지' }))
    await act(async () => fireEvent.change(again.getByRole('textbox', { name: '다른 이모지 입력하기' }), { target: { value: '가' } }))
    expect(hub.getPage('plan')?.icon).toMatchObject({ type: 'symbol' })
    await act(async () =>
        fireEvent.change(again.getByRole('textbox', { name: '다른 이모지 입력하기' }), { target: { value: '\u{1F9D1}\u200D\u{1F680}' } }),
    )
    await waitFor(() => expect(hub.getPage('plan')?.icon).toEqual({ type: 'emoji', value: '\u{1F9D1}\u200D\u{1F680}' }), PATIENCE)
    expect(within(list()).getByText('\u{1F9D1}\u200D\u{1F680}')).toBeDefined()
})

/** The canvases of the tests hold no pixels, so what they draw and write is made up. */
const drawAs = (bytes: string) => {
    const context = { drawImage: mock(), getImageData: () => ({ data: new Uint8ClampedArray([0, 0, 0, 255]) }) }
    const spies = [
        spyOn(HTMLImageElement.prototype, 'decode').mockImplementation(async function (this: HTMLImageElement) {
            Object.defineProperties(this, { naturalWidth: { value: 400 }, naturalHeight: { value: 300 } })
        }),
        spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => Object.assign(Object.create(null), context)),
        spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation((callback, type) => callback(new Blob([bytes], { type }))),
    ]
    return { context, restore: () => spies.forEach((spy) => spy.mockRestore()) }
}

const pickPicture = (file: File) =>
    act(async () => fireEvent.change(document.querySelector('[data-slot=page-icon-dialog] input[type=file]')!, { target: { files: [file] } }))

test('내 그림을 줄여 아이콘으로 쓰고, 다른 폴더에서 다시 고른다', async () => {
    const hub = await start()
    const drawing = drawAs('logo')
    const picture = { type: 'picture', data: `data:image/webp;base64,${btoa('logo')}` } as const
    try {
        const look = await openLook()
        await press(look.getByRole('button', { name: '아이콘 고르기' }))
        const dialog = within(await screen.findByRole('dialog', { name: '아이콘' }))
        await press(dialog.getByRole('radio', { name: '그림' }))
        expect(dialog.queryByRole('region', { name: '쓰고 있는 그림' }) === null).toBe(true)
        await pickPicture(new File(['photo'], 'logo.jpg', { type: 'image/jpeg' }))
        await waitFor(() => expect(hub.getPage('plan')?.icon).toEqual(picture), PATIENCE)
        expect(drawing.context.drawImage.mock.lastCall?.slice(1)).toEqual([50, 0, 300, 300, 0, 0, 128, 128])
    } finally {
        drawing.restore()
    }
    const getSources = (place: HTMLElement) => [...place.querySelectorAll('img')].map((image) => image.getAttribute('src'))
    expect(getSources(list())).toEqual([picture.data])
    expect(getSources(body())).toEqual([picture.data])

    const tree = screen.getAllByRole('tree', { name: '폴더' })[0]!
    await act(async () => fireEvent.contextMenu(within(tree).getByText('업무')))
    await press(await screen.findByRole('menuitem', { name: '아이콘 고르기' }))
    const again = within(await screen.findByRole('dialog', { name: '아이콘' }))
    await press(again.getByRole('radio', { name: '그림' }))
    await press(again.getByRole('button', { name: '계획의 그림' }))
    await waitFor(() => expect(hub.getPage('work')?.icon).toEqual(picture), PATIENCE)
    expect(getSources(tree)).toEqual([picture.data])
})

test('열지 못하는 그림이면 아이콘이 그대로다', async () => {
    const hub = await start()
    const decode = spyOn(HTMLImageElement.prototype, 'decode').mockRejectedValue(new Error('no picture'))
    try {
        const look = await openLook()
        await press(look.getByRole('button', { name: '아이콘 고르기' }))
        const dialog = within(await screen.findByRole('dialog', { name: '아이콘' }))
        await press(dialog.getByRole('radio', { name: '그림' }))
        await pickPicture(new File(['text'], 'logo.png', { type: 'image/png' }))
        await waitFor(() => expect(toast.showError).toHaveBeenCalledWith('이 그림을 아이콘으로 쓰지 못했습니다'), PATIENCE)
        expect(dialog.getByRole('button', { name: '그림 고르기' }).getAttribute('aria-busy')).toBeNull()
        expect(hub.sent).toHaveLength(0)
    } finally {
        decode.mockRestore()
    }
})

test('폴더를 갤러리로 보고, 카드에서도 메모를 고른다', async () => {
    const hub = await start('/app/f/work')
    await openMenu(within(list()).getByRole('button', { name: '정렬' }))
    await press(await screen.findByRole('menuitemcheckbox', { name: '갤러리로 보기' }))
    await waitFor(() => expect(hub.getPage('work')?.style).toEqual({ isGallery: true }), PATIENCE)
    expect(list().querySelectorAll('[data-slot=memo-list-card]')).toHaveLength(2)
    expect(within(list()).getByText('고치지 못한다')).toBeDefined()
    await openMenu(within(list()).getByRole('button', { name: '폴더 메뉴' }))
    await press(await screen.findByRole('menuitem', { name: '여러 개 고르기' }))
    await press(within(list()).getByRole('checkbox', { name: /계획/ }))
    expect(within(list()).getByText('1개 고름')).toBeDefined()
})

test('떠 있는 목차는 설정에 남고 제목으로 데려간다', async () => {
    const hub = await start()
    const look = await openLook()
    await press(look.getByRole('link', { name: '모든 메모의 목차와 글자 크기 정하기' }))
    const field = await screen.findByRole('switch', { name: '떠 있는 목차' })
    await waitFor(() => expect(document.activeElement).toBe(field))
    await press(field)
    await waitFor(() => expect(hub.settingsChanges).toContainEqual({ client: { showsContents: true } }), PATIENCE)
    await visitMemoScreen('/app/p/plan?in=work')
    const contents = within(await within(body()).findByRole('complementary', { name: '떠 있는 목차' }, PATIENCE))
    expect(contents.getByRole('button', { name: '둘째' })).toBeDefined()
})
