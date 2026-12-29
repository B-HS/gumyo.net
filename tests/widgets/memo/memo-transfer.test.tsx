import { File as StoredFile } from 'node:buffer'
import { afterAll, afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import * as sonner from 'sonner'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { SetLocaleContext } from '@shared/i18n/use-set-locale'
import * as downloads from '@shared/lib/download-blob'
import { readZip } from '@shared/lib/zip/read-zip'
import { createZipWriter } from '@shared/lib/zip/write-zip'
import memoKo from '@shared/memo/messages/ko.json'
import { createMemoFolder, createMemoPage } from '@tests/support/create-memo-page'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeMemoHub } from '@tests/support/fake-memo-hub'
import { mockMemoNavigation } from '@tests/support/memo-navigation'
import { mockNextIntl } from '@tests/support/next-intl'

const PATIENCE = { timeout: 4_000 }
const USER = { id: 'user-1', name: '김하늘', email: 'sky@example.com', role: 'admin' }
const AT = new Date(2026, 11, 1)

const toast = Object.assign(mock(), { success: mock(), error: mock() })
const downloadBlob = mock<(blob: Blob, name: string) => void>()
mock.module('sonner', () => ({ ...sonner, toast }))
mock.module('@shared/lib/download-blob', () => ({ ...downloads, downloadBlob }))
mock.module('@entities/auth/auth-client', () => ({
    authClient: { signOut: mock(), getSession: async () => ({ data: { user: USER, permissions: {} }, error: null }) },
}))
mockMemoNavigation()
mockNextIntl(memoKo)

const BrowserWorker = globalThis.Worker
Reflect.set(globalThis, 'Worker', undefined)
afterAll(() => void Reflect.set(globalThis, 'Worker', BrowserWorker))

const { MemoApp } = await import('@widgets/memo/memo-app/memo-app.client')

const PAGES = [
    createMemoFolder({ id: 'notes', systemName: 'notes', title: '메모', position: 'a0' }),
    createMemoFolder({ id: 'trip', title: '여행', position: 'a1' }),
    createMemoPage({ id: 'pack', title: '짐', parentId: 'trip' }),
    createMemoPage({ id: 'home', title: '집안일', parentId: 'notes' }),
]
const BODIES = { pack: [{ type: 'paragraph', content: [{ type: 'text', text: '옷 네 벌' }] }] }

const press = (element: HTMLElement) => act(async () => fireEvent.click(element))
const openMenu = (button: HTMLElement) => act(async () => fireEvent.keyDown(button, { key: 'Enter' }))

const show = (path = '/app') => {
    window.history.replaceState(null, '', path)
    const Wrapper = createQueryWrapper(new QueryClient({ defaultOptions: { queries: { retry: false } } }))
    return render(
        <Wrapper>
            <SetLocaleContext value={() => undefined}>
                <TooltipProvider>
                    <MemoApp user={USER} renderedAddress={path} defaultCollapsed={false} />
                </TooltipProvider>
            </SetLocaleContext>
        </Wrapper>,
    )
}

const start = (path?: string) => {
    const hub = setUpFakeMemoHub({ pages: PAGES, bodies: BODIES })
    return { hub, view: show(path) }
}

const openFromSettings = async (name: string) => {
    await screen.findAllByText('집안일', undefined, PATIENCE)
    await openMenu(screen.getAllByRole('button', { name: /계정 메뉴/ })[0]!)
    await press(await screen.findByRole('menuitem', { name: '설정' }))
    await press(within(await screen.findByRole('dialog', { name: '설정' })).getByRole('button', { name: `${name}: 열기` }))
    return within(await screen.findByRole('dialog', { name }, PATIENCE))
}

const createZip = async (files: Readonly<Record<string, string>>) => {
    const zip = createZipWriter()
    for (const [path, content] of Object.entries(files)) await zip.add(path, content, AT)
    /** Only the file of the runtime itself can be stored, as browsers store theirs. */
    return new StoredFile([await zip.finish().arrayBuffer()], '옛 메모.zip')
}

const choose = (files: readonly (File | StoredFile)[]) =>
    act(async () => fireEvent.change(document.querySelector('input[type=file][multiple]')!, { target: { files } }))

beforeEach(() => {
    window.innerWidth = 1440
    toast.mockClear()
    toast.error.mockClear()
    downloadBlob.mockClear()
})

afterEach(() => {
    cleanup()
    window.localStorage.clear()
    Reflect.deleteProperty(globalThis, 'indexedDB')
})

describe('가져오기', () => {
    test('고른 ZIP 이 새 폴더로 들어오고, 빠진 것과 폴더 열기를 보인다', async () => {
        const { hub } = start()
        hub.transfer.refusedTitle = '나쁜 메모'
        const dialog = await openFromSettings('가져오기')
        const submit = dialog.getByRole('button', { name: '가져오기' })
        expect(submit).toHaveProperty('disabled', true)

        await choose([
            await createZip({
                '집/전구.md': '# 전구\n\n두 개',
                '나쁜 메모.md': '글',
                '안 쓰는 것.pdf': 'x',
                '비용.csv': '달,금액\n10월,12\n11월,13\n',
            }),
        ])
        expect(dialog.getByText('옛 메모.zip')).toBeDefined()
        await press(submit)

        await waitFor(() => expect(dialog.getByRole('status').textContent).toBe('6개를 가져왔습니다.'), PATIENCE)
        const left = within(dialog.getByRole('list', { name: '빠진 것 3개' }))
        expect(left.getAllByRole('listitem').map(({ textContent }) => textContent)).toEqual([
            '나쁜 메모.md서버가 받지 않았습니다.',
            '비용.csv속성에 맞지 않는 값 1개가 빠졌습니다.',
            '안 쓰는 것.pdf어느 메모에서도 쓰지 않는 파일입니다.',
        ])
        expect(hub.transfer.pages.map(({ title, kind }) => [title, kind])).toEqual([
            ['옛 메모', 'folder'],
            ['집', 'folder'],
            ['비용', 'database'],
            ['전구', 'page'],
        ])

        await press(dialog.getByRole('button', { name: '폴더 열기' }))
        await waitFor(() => expect(window.location.pathname).toBe(`/app/f/${hub.transfer.pages[0]?.id}`), PATIENCE)
        expect(screen.queryAllByRole('dialog').length).toBe(0)
    }, 30_000)

    test('메모 하나는 기본 폴더에 들어간다', async () => {
        const { hub } = start()
        const dialog = await openFromSettings('가져오기')
        await choose([new File(['글'], '한 장.md')])
        await press(dialog.getByRole('button', { name: '가져오기' }))
        await waitFor(() => expect(dialog.getByRole('status').textContent).toBe('1개를 가져왔습니다.'), PATIENCE)
        expect(hub.transfer.pages).toEqual([expect.objectContaining({ title: '한 장', parentId: 'notes' })])
        expect(dialog.queryByRole('button', { name: '폴더 열기' })).toBeNull()
    }, 30_000)

    test('창을 닫아도 이어지고, 끝나면 알린다', async () => {
        const { hub } = start()
        const gate = Promise.withResolvers<void>()
        hub.transfer.gate = gate.promise
        const dialog = await openFromSettings('가져오기')
        await choose([await createZip({ 'a.md': '글', 'b.md': '글' })])
        await press(dialog.getByRole('button', { name: '가져오기' }))
        await dialog.findByRole('progressbar', { name: '메모를 가져오는 중' }, PATIENCE)
        await press(dialog.getAllByRole('button', { name: '닫기' })[0]!)

        await act(async () => gate.resolve())
        await waitFor(() => expect(toast).toHaveBeenCalledWith('메모를 모두 가져왔습니다.', expect.anything()), PATIENCE)
        expect(hub.transfer.pages.length).toBe(3)
    }, 30_000)

    test('탭을 닫았다 열면 남은 것을 이어서 하고, 같은 메모가 두 번 오지 않는다', async () => {
        const { hub, view } = start()
        hub.transfer.gate = Promise.withResolvers<void>().promise
        const dialog = await openFromSettings('가져오기')
        await choose([await createZip({ 'a.md': '글', 'b.md': '글' })])
        await press(dialog.getByRole('button', { name: '가져오기' }))
        await dialog.findByRole('progressbar', { name: '메모를 가져오는 중' }, PATIENCE)
        view.unmount()

        hub.transfer.gate = Promise.resolve()
        show()
        await waitFor(() => expect(toast).toHaveBeenCalledWith('가져오다 멈춘 메모가 남아 있습니다.', expect.anything()), PATIENCE)
        const again = await openFromSettings('가져오기')
        expect(again.getByRole('status').textContent).toBe('가져오기를 멈췄습니다.')
        await press(again.getByRole('button', { name: '이어서 가져오기' }))
        await waitFor(() => expect(again.getByRole('status').textContent).toBe('3개를 가져왔습니다.'), PATIENCE)
        expect(hub.transfer.pages.map(({ title }) => title)).toEqual(['옛 메모', 'a', 'b'])
    }, 30_000)

    test('그만두면 처음으로 돌아간다', async () => {
        const { hub } = start()
        hub.transfer.gate = Promise.withResolvers<void>().promise
        const dialog = await openFromSettings('가져오기')
        await choose([await createZip({ 'a.md': '글', 'b.md': '글' })])
        await press(dialog.getByRole('button', { name: '가져오기' }))
        await dialog.findByRole('progressbar', { name: '메모를 가져오는 중' }, PATIENCE)
        await press(dialog.getByRole('button', { name: '멈추기' }))
        expect(dialog.getByRole('status').textContent).toBe('가져오기를 멈췄습니다.')
        await press(dialog.getByRole('button', { name: '그만두기' }))
        expect(await dialog.findByText('파일 고르기', undefined, PATIENCE)).toBeDefined()
    }, 30_000)
})

describe('내보내기', () => {
    const readArchive = async () => {
        await waitFor(() => expect(downloadBlob).toHaveBeenCalled(), PATIENCE)
        const [blob, name] = downloadBlob.mock.calls[0] ?? []
        const entries = await readZip(blob ?? new Blob())
        return { name, texts: new Map(await Promise.all(entries.map(async ({ path, read }) => [path, await (await read()).text()] as const))) }
    }

    test('모든 메모를 폴더대로 묶어 내려받는다', async () => {
        start()
        const dialog = await openFromSettings('내보내기')
        expect(dialog.getByText('모든 메모 2개를 앱 없이도 열리는 ZIP 하나로 만듭니다.')).toBeDefined()
        await press(dialog.getByRole('button', { name: 'ZIP 만들기' }))
        const { name, texts } = await readArchive()
        expect(name).toBe('모든 메모.zip')
        expect(texts.get('여행/짐.md')).toBe('# 짐\n\n옷 네 벌\n')
        expect([...texts.keys()]).toEqual(['메모/집안일.md', '여행/짐.md'])
        expect(dialog.getByRole('status').textContent).toBe('2개를 담아 내려받았습니다.')
    }, 30_000)

    test('폴더의 메뉴에서 그 폴더만 HTML 로 만든다', async () => {
        start('/app/f/trip')
        await screen.findAllByText('짐', undefined, PATIENCE)
        await openMenu(screen.getByRole('button', { name: '폴더 메뉴' }))
        await press(await screen.findByRole('menuitem', { name: '내보내기' }))
        const dialog = within(await screen.findByRole('dialog', { name: '내보내기' }))
        await press(dialog.getByRole('radio', { name: 'HTML' }))
        await press(dialog.getByRole('button', { name: 'ZIP 만들기' }))
        const { name, texts } = await readArchive()
        expect(name).toBe('여행.zip')
        expect(texts.get('짐.html')).toContain('<p>옷 네 벌</p>')
    }, 30_000)
})
