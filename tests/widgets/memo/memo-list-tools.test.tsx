import { afterEach, beforeEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import * as sonner from 'sonner'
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
mock.module('sonner', () => ({ ...sonner, toast: Object.assign(mock(), { success: mock(), error: mock() }) }))
mockMemoNavigation()
mockNextIntl(memoKo)

const { MemoApp } = await import('@widgets/memo/memo-app/memo-app.client')

const paragraph = (value: string) => ({ type: 'paragraph', content: [{ type: 'text', text: value }] })

const MADE = '2026-12-01T01:30:00.000Z'
const PAGES = [
    createMemoFolder({ id: 'notes', systemName: 'notes', title: '메모', position: 'a0' }),
    createMemoFolder({ id: 'work', title: '업무', position: 'a1' }),
    createMemoFolder({ id: 'home', title: '집', position: 'a2' }),
    createMemoPage({
        id: 'plan',
        title: '계획',
        parentId: 'work',
        createdAt: MADE,
        updatedAt: '2026-12-20T01:00:00.000Z',
        digest: { taskCount: 5, doneCount: 2, fileCount: 1, imageId: null },
    }),
    createMemoPage({ id: 'release', title: '배포 목록', parentId: 'work', updatedAt: '2026-12-19T01:00:00.000Z' }),
    createMemoPage({ id: 'budget', title: '예산', parentId: 'work', updatedAt: '2026-12-18T01:00:00.000Z' }),
]
const PATIENCE = { timeout: 10_000 }

const list = () => screen.getByRole('region', { name: '메모 목록' })
const body = () => screen.getByRole('region', { name: '메모 본문' })
const press = (element: HTMLElement) => act(async () => fireEvent.click(element))

const start = async (path: string, answer?: Parameters<typeof setUpFakeMemoHub>[0]['answer']) => {
    window.history.replaceState(null, '', path)
    const hub = setUpFakeMemoHub({ pages: PAGES, bodies: { plan: [paragraph('수요일에 배포한다')] }, answer })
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

const openMenu = (trigger: HTMLElement) => act(async () => fireEvent.keyDown(trigger, { key: 'Enter' }))
const openRowMenu = async (name: string) => {
    await act(async () => fireEvent.contextMenu(await within(list()).findByRole('link', { name: new RegExp(name) })))
    return screen.findByRole('menu')
}
const startChoice = async () => {
    await within(list()).findByRole('link', { name: /계획/ })
    await openMenu(within(list()).getByRole('button', { name: '폴더 메뉴' }))
    await press(await screen.findByRole('menuitem', { name: '여러 개 고르기' }))
}
const listTitles = () =>
    within(list())
        .getAllByRole('checkbox')
        .flatMap((box) => box.getAttribute('aria-label') ?? [])

beforeEach(() => {
    window.innerWidth = 1440
})

afterEach(() => {
    cleanup()
    window.localStorage.clear()
    Reflect.deleteProperty(globalThis, 'indexedDB')
})

test('줄에 끝낸 할 일과 첨부의 수가 나온다', async () => {
    await start('/app/f/work')
    const row = await within(list()).findByRole('link', { name: /계획/ })
    expect(row.textContent).toContain('할 일 5개 가운데 2개 끝냄')
    expect(row.textContent).toContain('첨부 1개')
})

test('여러 개를 골라 한꺼번에 옮기고, 지운 것은 되돌린다', async () => {
    const hub = await start('/app/f/work')
    await startChoice()
    expect(listTitles()).toEqual(['계획 고르기', '배포 목록 고르기', '예산 고르기', '모두 고르기'])
    await press(within(list()).getByRole('checkbox', { name: '계획 고르기' }))
    await act(async () => fireEvent.click(within(list()).getByRole('checkbox', { name: '예산 고르기' }), { shiftKey: true }))
    expect(within(list()).getByText('3개 고름')).toBeDefined()
    await press(within(list()).getByRole('checkbox', { name: '배포 목록 고르기' }))
    expect(within(list()).getByText('2개 고름')).toBeDefined()

    await press(within(list()).getByRole('button', { name: '옮기기' }))
    const dialog = await screen.findByRole('dialog', { name: '고른 메모 옮기기' })
    await press(within(dialog).getByRole('treeitem', { name: '집' }))
    await press(within(dialog).getByRole('button', { name: '옮기기' }))
    await waitFor(() => expect([hub.getPage('plan')?.parentId, hub.getPage('budget')?.parentId]).toEqual(['home', 'home']), PATIENCE)
    expect(hub.getPage('release')?.parentId).toBe('work')
    expect(within(list()).getByText('0개 고름')).toBeDefined()

    await press(within(list()).getByRole('checkbox', { name: '모두 고르기' }))
    await press(within(list()).getByRole('button', { name: '지우기' }))
    await waitFor(() => expect(hub.getPage('release')?.trashedAt).not.toBeNull(), PATIENCE)
    await press(within(list()).getByRole('button', { name: '마치기' }))
    expect(within(list()).queryAllByRole('checkbox')).toEqual([])
})

test('Shift 를 누르고 누르면 열려 있는 메모부터 고른다', async () => {
    await start('/app/p/plan?in=work')
    const row = await within(list()).findByRole('link', { name: /배포 목록/ })
    await act(async () => fireEvent.click(row, { shiftKey: true }))
    expect(within(list()).getByText('2개 고름')).toBeDefined()
    expect(window.location.pathname).toBe('/app/p/plan')
})

test('복제는 hub 가 하고, 끝나면 알린다', async () => {
    const copied: unknown[] = []
    await start('/app/f/work', ({ pathname, body: request }) => {
        if (pathname !== '/api/memo/pages/plan/duplicate') return null
        copied.push(request)
        return Response.json({ success: true, data: { id: 'copy' } }, { status: 201 })
    })
    await press(within(await openRowMenu('계획')).getByRole('menuitem', { name: '복제' }))
    await waitFor(() => expect(sonner.toast.success).toHaveBeenCalledWith('복제했습니다.', {}), PATIENCE)
    expect(copied).toEqual([{ id: expect.any(String) }])
})

test('고칠 수 없게 한 메모는 읽기만 되고, 다시 고칠 수 있게 한다', async () => {
    const hub = await start('/app/p/plan?in=work')
    await within(body()).findByRole('textbox', { name: '메모 본문' }, PATIENCE)
    await openMenu(within(body()).getByRole('button', { name: '더 보기' }))
    await press(await screen.findByRole('menuitem', { name: '고칠 수 없게 하기' }))
    await waitFor(() => expect(hub.getPage('plan')?.isReadOnly).toBe(true), PATIENCE)
    expect(within(body()).queryByRole('textbox', { name: '제목' }) === null).toBe(true)
    await press(within(body()).getByRole('button', { name: '다시 고칠 수 있게 하기' }))
    await waitFor(() => expect(hub.getPage('plan')?.isReadOnly).toBe(false), PATIENCE)
})

test('고친 시각을 누르면 만든 시각이 나온다', async () => {
    await start('/app/p/plan?in=work')
    await press(await within(body()).findByRole('button', { name: /마지막 수정/ }))
    expect(
        within(body())
            .getByRole('button', { name: /만든 시각/ })
            .querySelector('time')?.dateTime,
    ).toBe(MADE)
})

test('폴더의 순서를 메뉴로 바꾼다', async () => {
    const hub = await start('/app/f/work')
    await within(list()).findByRole('link', { name: /계획/ })
    const tree = screen.getAllByRole('tree', { name: '폴더' })[0]!
    await act(async () => fireEvent.contextMenu(within(tree).getByRole('treeitem', { name: /집/ })))
    await press(await screen.findByRole('menuitem', { name: '위로' }))
    await waitFor(() => expect((hub.getPage('home')?.position ?? 'z') < 'a1').toBe(true), PATIENCE)
    expect((hub.getPage('home')?.position ?? '') > 'a0').toBe(true)
})

test('설정을 켜면 메뉴에서 id 를 복사한다', async () => {
    const texts: string[] = []
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (text: string) => void texts.push(text) } })
    await start('/app/f/work')
    expect(within(await openRowMenu('계획')).queryByRole('menuitem', { name: 'id 복사' })).toBeNull()
    await act(async () => fireEvent.keyDown(screen.getByRole('menu'), { key: 'Escape' }))
    await openMenu(screen.getAllByRole('button', { name: /계정 메뉴/ })[0]!)
    await press(await screen.findByRole('menuitem', { name: '설정' }))
    await press(await screen.findByRole('switch', { name: '메뉴에 id 복사 보이기' }))
    await act(async () => fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Escape' }))
    await press(within(await openRowMenu('계획')).getByRole('menuitem', { name: 'id 복사' }))
    expect(texts).toEqual(['plan'])
})

test('찾은 것의 순서를 고르면 hub 에도 그 순서로 묻는다', async () => {
    const hub = await start('/app/f/work')
    await within(list()).findByRole('link', { name: /계획/ })
    await act(async () => fireEvent.keyDown(document.body, { key: 'k', ctrlKey: true }))
    const field = await screen.findByRole('combobox', { name: '찾기' })
    await act(async () => fireEvent.change(field, { target: { value: '배포' } }))
    await openMenu(await screen.findByRole('button', { name: '찾은 순서: 맞는 순서' }))
    await press(await screen.findByRole('menuitemradio', { name: '제목' }))
    await waitFor(() => expect(hub.searches.at(-1)).toMatchObject({ text: '배포', sorts: [{ field: 'title', direction: 'asc' }] }), PATIENCE)
    const names = screen.getAllByRole('option').map(({ textContent }) => textContent ?? '')
    expect(names.findIndex((name) => name.startsWith('계획')) < names.findIndex((name) => name.startsWith('배포 목록'))).toBe(true)
})
