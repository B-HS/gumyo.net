import { afterEach, beforeEach, expect, mock, test } from 'bun:test'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import memoKo from '@shared/memo/messages/ko.json'
import { createMemoFolder, createMemoPage } from '@tests/support/create-memo-page'
import { createMemoProperty, createMemoSource } from '@tests/support/create-memo-source'
import { setUpFakeExtensionBrowser } from '@tests/support/fake-extension-browser'
import { mockNextIntl } from '@tests/support/next-intl'

mockNextIntl(memoKo)
const { ClipperPopup } = await import('@widgets/memo/clipper/clipper-popup.client')
const { ClipperOptions } = await import('@widgets/memo/clipper/clipper-options.client')
const { startClipperMenu } = await import('@features/memo/clipper/start-clipper-menu')

const PAGE = { title: '좋은 글', url: 'https://example.com/a', selection: '<p>고른 <b>말</b></p>', article: '<p>모든 글</p>' }
const FOLDERS = [
    createMemoFolder({ id: 'notes', systemName: 'notes', title: '메모' }),
    createMemoFolder({ id: 'trip', title: '여행', parentId: 'notes' }),
    createMemoFolder({ id: 'quick', systemName: 'quick_notes', title: '빠른 메모' }),
    createMemoPage({ id: 'links', kind: 'database', title: '읽을 것' }),
]
const SOURCE = createMemoSource({
    id: 'src',
    databaseId: 'links',
    properties: [createMemoProperty('title', { id: 't' }), createMemoProperty('url', { id: 'address' })],
})

const realFetch = globalThis.fetch
type Sent = { method: string; path: string; token: string | null; credentials: string | undefined; body: Record<string, unknown> }

const setUpHub = ({ status = 200, known = [] as readonly unknown[] } = {}) => {
    const sent: Sent[] = []
    globalThis.fetch = mock(async (url: string, init: RequestInit = {}) => {
        const { pathname } = new URL(url)
        const path = pathname.replace('/api/memo', '')
        const body: Record<string, unknown> = typeof init.body === 'string' ? JSON.parse(init.body) : {}
        sent.push({ method: init.method ?? 'GET', path, token: new Headers(init.headers).get('Authorization'), credentials: init.credentials, body })
        if (status !== 200) return Response.json({ success: false, error: { code: 'UNAUTHORIZED', message: '' } }, { status })
        const made = createMemoPage({ id: 'made' })
        const answers = new Map<string, unknown>([
            ['/bootstrap', { folders: FOLDERS }],
            ['/quick-notes/lookup', known],
            ['/quick-notes', { page: made, isNew: true }],
            ['/databases/links', { sources: [SOURCE] }],
            ['/pages', made],
        ])
        return Response.json({ success: true, data: answers.get(path) })
    }) as unknown as typeof fetch
    return { sent, listWritten: () => sent.filter(({ method }) => method === 'POST') }
}

const press = (name: string) => act(async () => fireEvent.click(screen.getByRole('button', { name })))
const open = async () => {
    render(<ClipperPopup />)
    await act(async () => Bun.sleep(20))
}

beforeEach(() => {
    window.close = () => undefined
})
afterEach(() => {
    cleanup()
    globalThis.fetch = realFetch
    Reflect.deleteProperty(globalThis, 'chrome')
})

test('고른 글이 있으면 그것을 빠른 메모에 토큰으로 저장하고 연다', async () => {
    const { listWritten, sent } = setUpHub()
    const { opened } = setUpFakeExtensionBrowser({ stored: { token: 'T' }, readPage: () => PAGE })
    await open()
    fireEvent.change(screen.getByRole('textbox', { name: '덧붙일 말' }), { target: { value: '나중에' } })
    await press('저장')
    expect(listWritten()).toEqual([
        expect.objectContaining({
            path: '/quick-notes',
            body: { id: expect.any(String), title: '좋은 글', url: PAGE.url, text: '나중에\n\n고른 **말**\n' },
        }),
    ])
    expect(sent.every(({ token, credentials }) => token === 'Bearer T' && credentials === 'omit')).toBe(true)
    await press('메모 열기')
    expect(opened[0]).toContain('/app/p/made')
})

test('데이터베이스를 고르면 주소를 속성에 넣은 행이 되고, 고른 곳을 기억한다', async () => {
    const { listWritten } = setUpHub()
    const { kept } = setUpFakeExtensionBrowser({ stored: { token: 'T' }, readPage: () => PAGE })
    await open()
    const place = screen.getByRole('combobox', { name: '저장할 곳' })
    expect([...place.querySelectorAll('option')].map(({ textContent }) => textContent)).toEqual(['빠른 메모', '메모', '\u2003여행', '읽을 것'])
    fireEvent.change(place, { target: { value: 'links' } })
    await act(async () => fireEvent.click(screen.getByRole('radio', { name: '본문' })))
    await press('저장')
    expect(listWritten()[0]).toMatchObject({
        path: '/pages',
        body: {
            parentId: 'links',
            sourceId: 'src',
            values: { address: { url: PAGE.url } },
            markdown: '[좋은 글](https://example.com/a)\n\n모든 글\n',
        },
    })
    expect(kept.get('place')).toBe('links')
})

test('이미 저장한 주소를 알리고, 토큰이 없거나 틀리면 설정으로 보낸다', async () => {
    setUpHub({ known: [createMemoPage({ id: 'old' })] })
    setUpFakeExtensionBrowser({ stored: { token: 'T' }, readPage: () => ({ ...PAGE, selection: '' }) })
    await open()
    expect(screen.getByText('이 주소를 담은 빠른 메모가 있습니다.')).toBeDefined()
    expect(screen.getByRole('radio', { name: '고른 글' }).hasAttribute('disabled')).toBe(true)
    cleanup()

    const { openOptionsPage } = setUpFakeExtensionBrowser()
    await open()
    await press('설정 열기')
    expect(openOptionsPage).toHaveBeenCalledTimes(1)
    cleanup()

    setUpHub({ status: 401 })
    setUpFakeExtensionBrowser({ stored: { token: '틀림' }, readPage: () => PAGE })
    await open()
    expect(screen.getByRole('status').textContent).toContain('토큰이 맞지 않거나')
})

test('토큰은 한 번 써 보고 맞을 때만 저장하고, 끊으면 지운다', async () => {
    setUpHub({ status: 401 })
    const { kept } = setUpFakeExtensionBrowser()
    render(<ClipperOptions />)
    fireEvent.change(screen.getByLabelText('API 토큰'), { target: { value: ' T ' } })
    await press('연결')
    expect([kept.size, screen.getByText(/토큰이 맞지 않거나/) !== null]).toEqual([0, true])
    setUpHub()
    await press('연결')
    expect(kept.get('token')).toBe('T')
    await press('연결 끊기')
    expect(kept.size).toBe(0)
})

test('오른쪽 단추의 메뉴로는 묻지 않고 빠른 메모에 저장한다', async () => {
    const { listWritten } = setUpHub()
    const { listeners, menu, badges } = setUpFakeExtensionBrowser({ stored: { token: 'T' }, readPage: () => PAGE })
    startClipperMenu(async () => ({ selection: '고른 글', article: '페이지' }))
    listeners.install.forEach((listen) => listen())
    await Bun.sleep(5)
    expect(menu.map(({ title }) => title)).toEqual(['고른 글', '페이지'])
    listeners.click.forEach((listen) => listen({ menuItemId: 'article' }, { id: 7 }))
    await Bun.sleep(20)
    expect(listWritten()[0]?.body).toMatchObject({ text: '모든 글\n', isContinued: false })
    expect(badges[0]).toBe('OK')
})
