import { afterEach, beforeEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import type { JSONContent } from '@tiptap/core'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { getTodayDateOnly } from '@shared/lib/date-only'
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

const PATIENCE = { timeout: 10_000 }
const paragraph = (text: string): JSONContent => ({ type: 'paragraph', content: [{ type: 'text', text }] })
const PAGES = [
    createMemoFolder({ id: 'notes', systemName: 'notes', title: '메모', position: 'a0' }),
    createMemoFolder({ id: 'work', title: '업무', position: 'a1' }),
    createMemoPage({ id: 'plan', title: '계획', parentId: 'work', tags: ['회의'], updatedAt: '2026-12-29T05:00:00.000Z' }),
    createMemoPage({ id: 'release', title: '배포 순서', parentId: 'work', updatedAt: '2026-12-29T04:00:00.000Z' }),
    createMemoPage({ id: 'shopping', title: '장보기', parentId: 'notes', updatedAt: '2026-12-29T03:00:00.000Z' }),
]
const BODIES = { plan: [paragraph('수요일에 배포한다')], release: [paragraph('먼저 검사한다')], shopping: [paragraph('우유')] }

type Options = Partial<Parameters<typeof setUpFakeMemoHub>[0]>

const start = async (path: string, options: Options = {}) => {
    window.history.replaceState(null, '', path)
    const hub = setUpFakeMemoHub({ pages: PAGES, bodies: BODIES, ...options })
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

const press = (element: HTMLElement) => act(async () => fireEvent.click(element))
const list = () => screen.getByRole('region', { name: '메모 목록' })
const sidebar = () => screen.getByRole('complementary', { name: '메모 메뉴' })
const openMenu = (trigger: HTMLElement) => act(async () => fireEvent.keyDown(trigger, { key: 'Enter' }))
const chooseFrom = async (trigger: HTMLElement, name: string) => {
    await openMenu(trigger)
    await press(await screen.findByRole('menuitem', { name }))
}
const chooseOfRow = async (name: RegExp, item: string) => {
    const row = await within(list()).findByRole('link', { name }, PATIENCE)
    await act(async () => fireEvent.contextMenu(row))
    await press(await screen.findByRole('menuitem', { name: item }))
}

beforeEach(() => {
    window.innerWidth = 1440
    window.localStorage.clear()
})

afterEach(cleanup)

test('메모를 옆과 가운데에 열고 닫는다', async () => {
    await start('/app/p/plan?in=work')
    await screen.findByText('수요일에 배포한다', undefined, PATIENCE)
    await chooseOfRow(/배포 순서/, '옆에서 열기')
    expect(new URLSearchParams(window.location.search).get('beside')).toBe('release')
    expect(await screen.findByText('먼저 검사한다', undefined, PATIENCE)).toBeDefined()
    expect(screen.getByText('수요일에 배포한다')).toBeDefined()

    const [, beside] = screen.getAllByRole('region', { name: '메모 본문' })
    await press(within(beside ?? list()).getByRole('button', { name: '닫기' }))
    expect(window.location.search).toBe('?in=work')
    expect(screen.getAllByRole('region', { name: '메모 본문' })).toHaveLength(1)

    await chooseOfRow(/배포 순서/, '가운데로 열기')
    const dialog = await screen.findByRole('dialog', { name: '배포 순서' })
    expect(await within(dialog).findByText('먼저 검사한다', undefined, PATIENCE)).toBeDefined()
    expect(within(dialog).getByRole('link', { name: '전체 화면으로 열기' }).getAttribute('href')).toBe('/app/p/release')
    await press(within(dialog).getByRole('button', { name: '닫기' }))
    await waitFor(() => expect(screen.queryByRole('dialog') === null).toBe(true))
})

test('경로에서 같은 폴더의 메모로 간다', async () => {
    await start('/app/p/plan?in=work')
    await screen.findByText('수요일에 배포한다', undefined, PATIENCE)
    await openMenu(screen.getByRole('button', { name: '같은 폴더의 메모' }))
    const items = (await screen.findAllByRole('menuitem')).map(({ textContent }) => textContent)
    expect(items).toEqual(['계획', '배포 순서'])
    await press(screen.getByRole('menuitem', { name: '배포 순서' }))
    expect(window.location.pathname).toBe('/app/p/release')
})

test('보기를 사이드바의 즐겨찾기에 고정했다 빼고, 너비를 바꾼다', async () => {
    const hub = await start('/app/library?kind=page')
    await screen.findByRole('table', { name: '라이브러리' }, PATIENCE)
    const favorites = () => within(sidebar()).queryByRole('region', { name: '즐겨찾기' })
    expect(favorites() === null).toBe(true)
    await press(screen.getByRole('button', { name: '사이드바에 고정' }))
    await waitFor(() => expect(hub.settingsChanges).toEqual([{ client: { pins: ['/app/library?kind=page'] } }]), PATIENCE)
    const pin = within(favorites() ?? document.body).getByRole('link', { name: '라이브러리 · 메모' })
    expect(pin.getAttribute('href')).toBe('/app/library?kind=page')
    expect(within(sidebar()).queryByRole('tab') === null).toBe(true)
    expect(within(sidebar()).getByRole('tree', { name: '폴더' })).toBeDefined()

    await act(async () => fireEvent.contextMenu(pin))
    await press(await screen.findByRole('menuitem', { name: '사이드바에서 빼기' }))
    await waitFor(() => expect(favorites() === null).toBe(true), PATIENCE)

    const line = within(sidebar()).getByRole('separator', { name: '사이드바의 너비' })
    await act(async () => fireEvent.keyDown(line, { key: 'ArrowRight' }))
    expect(line.getAttribute('aria-valuenow')).toBe('272')
    expect(sidebar().style.width).toBe('272px')
    await act(async () => fireEvent.doubleClick(line))
    expect(sidebar().style.width).toBe('')
})

test('라이브러리에서 찾고 정렬한다', async () => {
    await start('/app/library')
    const table = await screen.findByRole('table', { name: '라이브러리' }, PATIENCE)
    const names = () =>
        within(table)
            .getAllByRole('row')
            .slice(1)
            .map((row) => within(row).getAllByRole('link')[0]?.textContent)
    await waitFor(() => expect(names()).toHaveLength(5), PATIENCE)
    expect(names().slice(0, 1)).toEqual(['계획'])
    await press(within(table).getByRole('button', { name: '이름' }))
    expect(names()).toEqual(['계획', '메모', '배포 순서', '업무', '장보기'])
    await press(within(table).getByRole('button', { name: '이름' }))
    expect(window.location.search).toBe('?sort=title&reversed=1')
    expect(names()).toEqual(['장보기', '업무', '배포 순서', '메모', '계획'])
    await act(async () => fireEvent.change(screen.getByRole('searchbox', { name: '이름과 태그로 찾기' }), { target: { value: '회의' } }))
    expect(names()).toEqual(['계획'])
})

test('고른 화면으로 시작하고, 홈에 최근과 다시 확인할 메모를 보인다', async () => {
    window.localStorage.setItem('memo:recent-pages', JSON.stringify(['shopping', 'gone']))
    const checked = createMemoPage({
        id: 'rules',
        title: '규칙',
        parentId: 'work',
        ownerId: USER.id,
        verification: { until: '2026-01-01', by: USER.id, at: '2025-12-01T00:00:00.000Z' },
    })
    await start('/app', { pages: [...PAGES, checked], settings: { client: { startPage: 'home' } } })
    const home = await screen.findByRole('region', { name: '홈' }, PATIENCE)
    expect(window.location.pathname).toBe('/app/home')
    const recent = await within(home).findByRole('region', { name: '최근에 연 메모' }, PATIENCE)
    await waitFor(
        () =>
            expect(
                within(recent)
                    .getAllByRole('link')
                    .map(({ textContent }) => textContent),
            ).toEqual(['장보기']),
        PATIENCE,
    )
    expect(await within(home).findByRole('link', { name: '규칙' }, PATIENCE)).toBeDefined()
})

test('최근에 연 메모는 여덟 개를 보이고, 더 보기로 모두 보인다', async () => {
    const opened = Array.from({ length: 10 }, (_, index) => createMemoPage({ id: `opened-${index}`, title: `연 메모 ${index}`, parentId: 'work' }))
    window.localStorage.setItem('memo:recent-pages', JSON.stringify(opened.map(({ id }) => id)))
    await start('/app/home', { pages: [...PAGES, ...opened] })
    const recent = await screen.findByRole('region', { name: '최근에 연 메모' }, PATIENCE)
    await waitFor(() => expect(within(recent).getAllByRole('link')).toHaveLength(8), PATIENCE)
    await press(within(recent).getByRole('button', { name: '2개 더 보기' }))
    expect(within(recent).getAllByRole('link')).toHaveLength(10)
    await press(within(recent).getByRole('button', { name: '줄여 보기' }))
    expect(within(recent).getAllByRole('link')).toHaveLength(8)
})

test('메모를 템플릿으로 저장하고, 템플릿으로 메모를 만든다', async () => {
    const template = createMemoPage({ id: 'weekly', title: '주간 회의', parentId: 'notes', isTemplate: true })
    const copy = createMemoPage({ id: 'copy', title: '계획', parentId: 'work', seq: 90 })
    const hub = await start('/app/p/plan?in=work', {
        pages: [...PAGES, template, copy],
        answer: ({ pathname }) => (pathname.endsWith('/plan/duplicate') ? Response.json({ success: true, data: { id: 'copy' } }) : null),
    })
    const pane = await screen.findByRole('region', { name: '메모 본문' }, PATIENCE)
    await within(pane).findByText('수요일에 배포한다', undefined, PATIENCE)
    await chooseFrom(within(pane).getByRole('button', { name: '더 보기' }), '템플릿으로 저장')
    await waitFor(() => expect(hub.getPage('copy')?.isTemplate).toBe(true), PATIENCE)

    await chooseFrom(within(list()).getByRole('button', { name: '템플릿으로 새 메모' }), '주간 회의')
    await waitFor(() => expect(window.location.pathname).not.toBe('/app/p/plan'), PATIENCE)
    const made = hub.getPage(window.location.pathname.split('/').at(-1) ?? '')
    expect(made).toMatchObject({ title: '주간 회의', parentId: 'work', isTemplate: false })

    await press(within(sidebar()).getByRole('link', { name: /^템플릿/ }))
    expect(await within(list()).findByRole('link', { name: /주간 회의/ })).toBeDefined()
    await chooseOfRow(/주간 회의/, '보통 메모로 바꾸기')
    await waitFor(() => expect(hub.getPage('weekly')?.isTemplate).toBe(false), PATIENCE)
})

test('메모의 담당과 확인 기한을 적는다', async () => {
    const hub = await start('/app/p/plan?in=work')
    const pane = await screen.findByRole('region', { name: '메모 본문' }, PATIENCE)
    await within(pane).findByText('수요일에 배포한다', undefined, PATIENCE)
    await chooseFrom(within(pane).getByRole('button', { name: '더 보기' }), '메모 확인')
    const dialog = await screen.findByRole('dialog', { name: '메모 확인' })
    await act(async () => fireEvent.change(within(dialog).getByRole('combobox', { name: '담당' }), { target: { value: USER.id } }))
    await press(within(dialog).getByRole('radio', { name: '확인함' }))
    await press(within(dialog).getByRole('radio', { name: '1주' }))
    await press(within(dialog).getByRole('button', { name: '저장' }))
    await waitFor(() => expect(hub.getPage('plan')?.verification?.until).toBeDefined(), PATIENCE)
    const today = getTodayDateOnly(Intl.DateTimeFormat().resolvedOptions().timeZone)
    expect(hub.getPage('plan')?.ownerId).toBe(USER.id)
    expect((hub.getPage('plan')?.verification?.until ?? '') > today).toBe(true)
    expect(within(pane).getByRole('button', { name: /확인함 · .*까지 내가 담당/ })).toBeDefined()
})

test('폴더를 이 기기에 두고 관리한다', async () => {
    await start('/app/p/plan?in=work')
    await screen.findByText('수요일에 배포한다', undefined, PATIENCE)
    await chooseOfRow(/배포 순서/, '이 기기에 두기')
    expect(window.localStorage.getItem('memo:kept-pages')).toBe('["release"]')
    await visitMemoScreen('/app/settings/offline')
    const chosen = await screen.findByRole('list', { name: '고른 것' })
    await waitFor(() => expect(within(chosen).getByRole('listitem').textContent).toContain('받음'), PATIENCE)
    await press(within(chosen).getByRole('button', { name: /이 기기에서 빼기/ }))
    expect(window.localStorage.getItem('memo:kept-pages')).toBe('[]')
})

test('빠른 메모에 주소를 붙이면 같은 주소를 담은 메모를 보인다', async () => {
    const asked: string[] = []
    await start('/app/p/plan?in=work', {
        answer: ({ pathname }) => {
            if (pathname !== '/api/memo/quick-notes/lookup') return null
            asked.push(pathname)
            return Response.json({ success: true, data: [PAGES[4]] })
        },
    })
    await screen.findByText('수요일에 배포한다', undefined, PATIENCE)
    await act(async () => fireEvent.keyDown(document.body, { key: 'n', code: 'KeyN', altKey: true, shiftKey: true }))
    const dialog = await screen.findByRole('dialog', { name: '빠른 메모' })
    const text = within(dialog).getByRole('textbox')
    await act(async () => fireEvent.paste(text, { clipboardData: { getData: () => '그냥 글' } }))
    expect(asked).toEqual([])
    await act(async () => fireEvent.paste(text, { clipboardData: { getData: () => 'https://example.com/a' } }))
    const found = await within(dialog).findByRole('region', { name: '이 주소를 담은 메모' }, PATIENCE)
    expect(asked).toHaveLength(1)
    await press(within(found).getByRole('link', { name: '장보기' }))
    expect(window.location.pathname).toBe('/app/p/shopping')
    await waitFor(() => expect(screen.queryByRole('dialog') === null).toBe(true))
})
