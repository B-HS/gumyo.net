import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import * as sonner from 'sonner'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import type { MemoView } from '@entities/memo/database/database.schema'
import { SetLocaleContext } from '@shared/i18n/use-set-locale'
import memoKo from '@shared/memo/messages/ko.json'
import { createMemoFile } from '@tests/support/create-memo-file'
import { createMemoPage } from '@tests/support/create-memo-page'
import { createMemoOption, createMemoProperty, createMemoSource, createMemoView } from '@tests/support/create-memo-source'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { createMemoAutomation } from '@tests/support/fake-memo-automations'
import { setUpFakeMemoHub } from '@tests/support/fake-memo-hub'
import { mockMemoNavigation } from '@tests/support/memo-navigation'
import { mockNextIntl } from '@tests/support/next-intl'

const USER = { id: 'user-1', name: '김하늘', email: 'sky@example.com', role: 'admin' }
const WIDE_SCREEN_PX = 1440
const NativeIntersectionObserver = globalThis.IntersectionObserver
const PATIENCE = { timeout: 10_000 }
const PATH = '/app/p/tasks'
const THUMBNAIL = 'data:image/gif;base64,R0lGODlhAQABAAAAACwAAAAAAQABAAA='

mock.module('sonner', () => ({ ...sonner, toast: Object.assign(mock(), { success: mock(), error: mock() }) }))
mock.module('@entities/auth/auth-client', () => ({
    authClient: { signOut: mock(), getSession: async () => ({ data: { user: USER, permissions: {} }, error: null }) },
}))
mockMemoNavigation()
mockNextIntl(memoKo)

const { MemoApp } = await import('@widgets/memo/memo-app/memo-app.client')

const createRow = (id: string, title: string, position: string, page = {}) =>
    createMemoPage({ id, title, position, parentId: 'tasks', sourceId: 'rows', ...page })

const PAGES = [
    createMemoPage({ id: 'tasks', kind: 'database', title: '할 일', position: 'a0' }),
    createRow('table', '표 화면', 'a0', {
        values: { status: { status: 'doing' }, area: { select: 'web' } },
        cover: { type: 'color', color: 'green' },
        digest: { taskCount: 0, doneCount: 0, fileCount: 1, imageId: 'picture' },
    }),
    createRow('alarm', '알림', 'a1', { values: { status: { status: 'todo' }, area: { select: 'web' } } }),
    createRow('backup', '백업', 'a2', {
        values: { status: { status: 'todo' }, area: { select: 'server' } },
        cover: { type: 'file', fileId: 'picture', offset: 0.25 },
    }),
]
const SOURCES = [
    createMemoSource({
        id: 'rows',
        databaseId: 'tasks',
        properties: [
            createMemoProperty('title', { id: 'title', name: '이름' }),
            createMemoProperty('status', {
                id: 'status',
                name: '상태',
                options: [
                    createMemoOption({ id: 'todo', name: '시작 전', group: 'todo' }),
                    createMemoOption({ id: 'doing', name: '진행 중', group: 'in_progress', position: 'a1' }),
                ],
            }),
            createMemoProperty('select', {
                id: 'area',
                name: '분야',
                options: [createMemoOption({ id: 'web', name: '웹' }), createMemoOption({ id: 'server', name: '서버', position: 'a1' })],
            }),
            createMemoProperty('button', { id: 'finish', name: '마침', config: { automationId: 'finish-it' } }),
        ],
    }),
]
const AUTOMATIONS = [
    createMemoAutomation({ id: 'finish-it', pageId: 'tasks', sourceId: 'rows', name: '끝내기', actions: [{ type: 'set_values', values: {} }] }),
]

const press = (element: HTMLElement) => act(async () => fireEvent.click(element))
const type = (element: HTMLElement, value: string) => act(async () => fireEvent.change(element, { target: { value } }))
const pane = () => screen.getByRole('region', { name: '데이터베이스' })
const listCards = (name: string) =>
    within(within(pane()).getByRole('list', { name }))
        .queryAllByRole('link')
        .map((link) => link.textContent)
const openContextMenu = async (element: HTMLElement) => {
    await act(async () => fireEvent.contextMenu(element))
    return screen.findByRole('menu', undefined, PATIENCE)
}

const start = async (view: Partial<MemoView> = {}) => {
    window.history.replaceState(null, '', PATH)
    const views = [createMemoView({ id: 'every', pageId: 'tasks', sourceId: 'rows', ...view })]
    const hub = setUpFakeMemoHub({
        pages: PAGES,
        sources: SOURCES,
        views,
        automations: AUTOMATIONS,
        files: [createMemoFile({ id: 'picture', kind: 'image', thumbnail: THUMBNAIL })],
    })
    const Wrapper = createQueryWrapper(new QueryClient({ defaultOptions: { queries: { retry: false } } }))
    render(
        <Wrapper>
            <SetLocaleContext value={() => undefined}>
                <TooltipProvider>
                    <MemoApp user={USER} renderedAddress={PATH} defaultCollapsed={false} />
                </TooltipProvider>
            </SetLocaleContext>
        </Wrapper>,
    )
    await waitFor(() => expect(within(pane()).getAllByRole('link', { name: '표 화면' }).length).toBeGreaterThan(0), PATIENCE)
    return hub
}

const openSettings = async () => {
    await press(within(pane()).getByRole('button', { name: '모양' }))
    return screen.findByRole('dialog', { name: '보기 설정' }, PATIENCE)
}

beforeEach(() => {
    Object.assign(globalThis, { IntersectionObserver: undefined })
    window.innerWidth = WIDE_SCREEN_PX
    window.localStorage.clear()
})

afterEach(() => {
    Object.assign(globalThis, { IntersectionObserver: NativeIntersectionObserver })
    cleanup()
    mock.restore()
})

describe('보드의 가로 묶음', () => {
    test('보기 설정에서 켜면 줄마다 나뉘고, 카드를 다른 줄로 옮기면 값이 바뀐다', async () => {
        const hub = await start({ type: 'board' })
        const form = await openSettings()
        await type(within(form).getByRole('combobox', { name: '가로 묶음' }), 'area')
        await act(async () => fireEvent.keyDown(form, { key: 'Escape' }))
        await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull(), PATIENCE)
        await act(async () => Bun.sleep(50))
        expect(listCards('시작 전, 웹')).toEqual(['알림'])
        expect(listCards('시작 전, 서버')).toEqual(['백업'])
        expect(listCards('진행 중, 웹')).toEqual(['표 화면'])

        const menu = await openContextMenu(within(pane()).getByRole('link', { name: '알림' }))
        await press(within(menu).getByRole('menuitem', { name: '옮기기: 서버' }))
        expect(listCards('시작 전, 웹')).toEqual([])
        expect(listCards('시작 전, 서버')).toEqual(['백업', '알림'])
        await waitFor(() => expect(hub.getPage('alarm')?.values).toEqual({ status: { status: 'todo' }, area: { select: 'server' } }), PATIENCE)

        await press(within(pane()).getByRole('button', { name: '서버 묶음' }))
        expect(within(pane()).queryByRole('list', { name: '시작 전, 서버' })).toBeNull()
    })

    test('줄 안에서 만든 행은 열과 줄의 값을 모두 갖는다', async () => {
        const hub = await start({ type: 'board', config: { subgroup: { propertyId: 'area', by: 'value', direction: 'asc' } } })
        await press(within(pane()).getByRole('button', { name: '진행 중, 서버에 새 행' }))
        await waitFor(() => {
            const added = hub.listRows('rows').find(({ title }) => title === '')
            expect(added?.values).toEqual({ status: { status: 'doing' }, area: { select: 'server' } })
        })
    })
})

describe('행의 순서', () => {
    test('정렬하지 않은 표에서 메뉴로 위아래로 옮긴다', async () => {
        const hub = await start()
        const listRows = () =>
            within(pane())
                .getAllByRole('checkbox', { name: / 고르기$/ })
                .slice(1)
                .map((box) => box.getAttribute('aria-label')?.replace(' 고르기', ''))
        const menu = await openContextMenu(within(pane()).getByRole('link', { name: '백업' }))
        expect(within(menu).queryByRole('menuitem', { name: '아래로 옮기기' })).toBeNull()
        await press(within(menu).getByRole('menuitem', { name: '위로 옮기기' }))
        expect(listRows()).toEqual(['표 화면', '백업', '알림'])
        await waitFor(() => expect(hub.sent).toMatchObject([{ type: 'page.move', pageId: 'backup', parentId: 'tasks' }]), PATIENCE)
    })

    test('정렬한 보기에서는 옮길 수 없다', async () => {
        await start({ config: { sorts: [{ field: 'title', direction: 'asc' }] } })
        const menu = await openContextMenu(within(pane()).getByRole('link', { name: '백업' }))
        expect(within(menu).queryByRole('menuitem', { name: '위로 옮기기' })).toBeNull()
        expect(document.querySelector('[data-slot=row-grip]')).toBeNull()
    })
})

describe('열의 줄바꿈', () => {
    test('열의 메뉴에서 켜면 보기에 남고, 같은 자리에서 끈다', async () => {
        const hub = await start()
        const head = within(pane()).getByRole('button', { name: '분야' })
        await act(async () => fireEvent.keyDown(head, { key: 'Enter' }))
        await press(await screen.findByRole('menuitem', { name: '줄바꿈하기' }))
        const readShown = () => hub.structure.getView('every')?.config.properties?.find(({ propertyId }) => propertyId === 'area')
        await waitFor(() => expect(readShown()?.isWrapped).toBe(true), PATIENCE)

        await act(async () => fireEvent.keyDown(within(pane()).getByRole('button', { name: '분야' }), { key: 'Enter' }))
        expect(await screen.findByRole('menuitem', { name: '한 줄로 보이기' })).toBeDefined()
    })
})

describe('카드', () => {
    test('카드와 리스트의 버튼은 행을 열지 않고 그 행에서 일한다', async () => {
        const hub = await start({ type: 'gallery' })
        const [button] = await within(pane()).findAllByRole('button', { name: '끝내기' }, PATIENCE)
        await press(button ?? document.body)
        await waitFor(() => expect(hub.automations.presses).toEqual([{ id: 'finish-it', rowId: 'table' }]), PATIENCE)
        expect(window.location.search).toBe('')

        await press(within(await openSettings()).getByRole('radio', { name: '리스트' }))
        expect(within(pane()).getAllByRole('button', { name: '끝내기' })).toHaveLength(3)
    })

    test('표지는 색이나 그림으로 보인다', async () => {
        const hub = await start({ type: 'gallery' })
        await type(within(await openSettings()).getByRole('combobox', { name: '카드 그림' }), 'cover')
        const cardOf = (name: string) => within(pane()).getByRole('link', { name }).closest('li')
        expect(cardOf('표 화면')?.querySelector('.bg-green-500')).not.toBeNull()
        const picture = await waitFor(() => {
            const found = cardOf('백업')?.querySelector('img')
            if (!found) throw new Error('no picture')
            return found
        }, PATIENCE)
        expect(picture.style.objectPosition).toBe('50% 25%')
        expect(cardOf('알림')?.querySelector('img, .bg-green-500')).toBeNull()
        await waitFor(() => expect(hub.structure.getView('every')?.config.card).toMatchObject({ picture: 'cover' }), PATIENCE)
    })

    test('본문의 첫 그림을 카드에 보인다', async () => {
        await start({ type: 'gallery', config: { card: { picture: 'content', size: 'medium', isFitted: false, hasColoredColumns: false } } })
        const cardOf = (name: string) => within(pane()).getByRole('link', { name }).closest('li')
        await waitFor(() => expect(cardOf('표 화면')?.querySelector('img')).not.toBeNull(), PATIENCE)
        expect(cardOf('백업')?.querySelector('img')).toBeNull()
    })
})
