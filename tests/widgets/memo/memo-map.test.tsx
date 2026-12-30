import { afterEach, beforeEach, describe, expect, mock, spyOn, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import type { MemoBlock } from '@entities/memo/body/body.schema'
import type { ViewType } from '@entities/memo/database/database.schema'
import { SetLocaleContext } from '@shared/i18n/use-set-locale'
import memoKo from '@shared/memo/messages/ko.json'
import { createMemoFolder, createMemoPage } from '@tests/support/create-memo-page'
import { createMemoProperty, createMemoSource, createMemoView } from '@tests/support/create-memo-source'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeMemoHub } from '@tests/support/fake-memo-hub'
import { mockMemoNavigation } from '@tests/support/memo-navigation'
import { mockNextIntl } from '@tests/support/next-intl'

const PATIENCE = { timeout: 10_000 }
const USER = { id: 'user-1', name: '김하늘', email: 'sky@example.com', role: 'admin' }

mock.module('@entities/auth/auth-client', () => ({
    authClient: { signOut: mock(), getSession: async () => ({ data: { user: USER, permissions: {} }, error: null }) },
}))
mockMemoNavigation()
mockNextIntl(memoKo)

const { MemoApp } = await import('@widgets/memo/memo-app/memo-app.client')

const createStop = (id: string, title: string, latitude: number, longitude: number) =>
    createMemoPage({
        id,
        title,
        parentId: 'trip',
        sourceId: 'rows',
        position: id,
        values: { where: { place: { name: `${title} 앞`, address: '', latitude, longitude } } },
    })
const ROWS = [
    createStop('a', '숙소', 33.4996, 126.5312),
    createStop('b', '빵집', 33.4997, 126.5313),
    createStop('c', '오름', 33.36, 126.76),
    createMemoPage({ id: 'd', title: '정하지 않은 곳', parentId: 'trip', sourceId: 'rows', position: 'd' }),
]

const press = (element: HTMLElement) => act(async () => fireEvent.click(element))

const start = async (
    type: ViewType,
    { hasPlaces = true, blocks = {} }: { hasPlaces?: boolean; blocks?: Record<string, readonly MemoBlock[]> } = {},
) => {
    const path = '/app/p/trip?view=view'
    window.history.replaceState(null, '', path)
    const hub = setUpFakeMemoHub({
        pages: [
            createMemoFolder({ id: 'notes', systemName: 'notes', title: '메모', position: 'a0' }),
            createMemoPage({ id: 'trip', kind: 'database', title: '제주', parentId: 'notes' }),
            ...ROWS.map((row) => ({ ...row, documentRevision: blocks[row.id] === undefined ? null : 1 })),
        ],
        sources: [
            createMemoSource({
                id: 'rows',
                databaseId: 'trip',
                properties: [
                    createMemoProperty('title', { id: 'name', name: '이름' }),
                    ...(hasPlaces ? [createMemoProperty('place', { id: 'where', name: '장소', position: 'a1' })] : []),
                ],
            }),
        ],
        views: [createMemoView({ id: 'view', pageId: 'trip', sourceId: 'rows', name: '보기', type })],
        blocks,
    })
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

/** Without it everything counts as seen. */
const originalIntersectionObserver = globalThis.IntersectionObserver

beforeEach(() => {
    window.innerWidth = 1440
    Object.assign(globalThis, { IntersectionObserver: undefined })
})

afterEach(() => {
    cleanup()
    mock.restore()
    window.localStorage.clear()
    delete process.env.NEXT_PUBLIC_MEMO_PLACE_SEARCH_URL
    Object.assign(globalThis, { IntersectionObserver: originalIntersectionObserver })
})

describe('지도', () => {
    test('행을 자리에 보이고, 겹치는 행은 모아서 고르게 한다', async () => {
        await start('map')
        const map = await screen.findByRole('application', { name: '지도' }, PATIENCE)
        expect(within(map).getByRole('link', { name: '오름' }).getAttribute('href')).toContain('c')
        expect(screen.getByText('장소가 없는 행 1개는 지도에 없습니다.')).toBeTruthy()

        const gathered = within(map).getByRole('button', { name: '행 2개' })
        await act(async () => fireEvent.keyDown(gathered, { key: 'Enter' }))
        expect(await screen.findByRole('menuitem', { name: '숙소' })).toBeTruthy()
        await press(screen.getByRole('menuitem', { name: '가까이 보기' }))
        await waitFor(() => expect(within(map).queryByRole('link', { name: '오름' })).not.toBeNull())
    })

    test('키보드와 단추로 움직이고, 다시 모두 보이게 한다', async () => {
        await start('map')
        const map = await screen.findByRole('application', { name: '지도' }, PATIENCE)
        expect(document.querySelectorAll('[data-slot=map] img').length).toBeGreaterThan(0)
        const readPin = () => map.querySelector<HTMLElement>('[data-slot=map-pin]:last-child')?.style.left
        const first = readPin()
        await act(async () => fireEvent.keyDown(map, { key: 'ArrowRight' }))
        expect(Number.parseFloat(readPin() ?? '')).toBeCloseTo(Number.parseFloat(first ?? '') - 80, 3)
        await press(screen.getByRole('button', { name: '모두 보이게' }))
        expect(readPin()).toBe(first)
        await press(screen.getByRole('button', { name: '가까이' }))
        expect(readPin()).not.toBe(first)
    })

    test('장소 속성이 없으면 만들라고 한다', async () => {
        await start('map', { hasPlaces: false })
        expect(await screen.findByText('장소 속성이 없습니다', undefined, PATIENCE)).toBeTruthy()
    })

    test('이름을 찾아 고르면 자리와 주소가 채워진다', async () => {
        process.env.NEXT_PUBLIC_MEMO_PLACE_SEARCH_URL = 'https://places.example/search'
        const hub = await start('table')
        const hubFetch = globalThis.fetch
        const asked: URL[] = []
        const found = [{ place_id: 7, name: '서울역', display_name: '서울역, 중구, 서울특별시', lat: '37.5546', lon: '126.9707' }]
        spyOn(globalThis, 'fetch').mockImplementation(
            Object.assign(
                async (input: RequestInfo | URL, init?: RequestInit) => {
                    const url = new URL(input instanceof Request ? input.url : input, window.location.href)
                    if (url.hostname !== 'places.example') return hubFetch(input, init)
                    asked.push(url)
                    return Response.json(url.searchParams.get('q') === '서울역' ? found : [])
                },
                { preconnect: hubFetch.preconnect },
            ),
        )
        const row = await screen.findByRole('row', { name: /정하지 않은 곳/ }, PATIENCE)
        await act(async () => fireEvent.doubleClick(row.querySelector('[data-property-id=where]')!))
        const editor = await screen.findByRole('dialog', { name: /장소/ }, PATIENCE)
        const field = within(editor).getByLabelText('이름')
        await act(async () => fireEvent.change(field, { target: { value: '없는 곳' } }))
        expect(asked).toEqual([])
        await press(within(editor).getByRole('button', { name: '찾기' }))
        expect(await within(editor).findByText(/찾은 곳이 없습니다/, undefined, PATIENCE)).toBeTruthy()

        await act(async () => fireEvent.change(field, { target: { value: '서울역' } }))
        await act(async () => fireEvent.keyDown(field, { key: 'Enter' }))
        await press(await within(editor).findByRole('button', { name: /중구/ }, PATIENCE))
        expect(asked.map(({ searchParams }) => searchParams.get('q'))).toEqual(['없는 곳', '서울역'])
        await press(within(editor).getByRole('button', { name: '마치기' }))
        await waitFor(() =>
            expect(hub.getPage('d')?.values.where).toEqual({
                place: { name: '서울역', address: '서울역, 중구, 서울특별시', latitude: 37.5546, longitude: 126.9707 },
            }),
        )
    })

    test('표에서 주소를 붙여 넣어 장소를 적는다', async () => {
        const hub = await start('table')
        const row = await screen.findByRole('row', { name: /정하지 않은 곳/ }, PATIENCE)
        const cell = row.querySelector<HTMLElement>('[data-property-id=where]')!
        await act(async () => fireEvent.doubleClick(cell))
        const editor = await screen.findByRole('dialog', { name: /장소/ })
        expect(within(editor).queryByRole('button', { name: '찾기' })).toBeNull()
        await act(async () => fireEvent.change(within(editor).getByLabelText('이름'), { target: { value: '바다' } }))
        await act(async () => fireEvent.change(within(editor).getByLabelText('자리'), { target: { value: '어딘가' } }))
        expect(within(editor).getByText(/자리를 읽지 못했습니다/)).toBeTruthy()
        await act(async () => fireEvent.change(within(editor).getByLabelText('자리'), { target: { value: 'https://maps.apple.com/?ll=33.3,126.2' } }))
        await press(within(editor).getByRole('button', { name: '마치기' }))
        await waitFor(() =>
            expect(hub.getPage('d')?.values.where).toEqual({ place: { name: '바다', address: '', latitude: 33.3, longitude: 126.2 } }),
        )
        expect(within(cell).getByRole('link').getAttribute('href')).toContain('mlat=33.3&mlon=126.2')
    })
})

describe('피드', () => {
    const createBlock = (id: string, text: string, type = 'paragraph'): MemoBlock => ({ id, parentId: null, type, text, props: {} })

    test('행마다 본문의 앞부분을 이어 보인다', async () => {
        await start('feed', {
            blocks: {
                a: [createBlock('a1', '체크인은 세 시부터', 'heading'), createBlock('a2', '짐은 먼저 맡길 수 있다.')],
                c: Array.from({ length: 30 }, (_, index) => createBlock(`c${index}`, `${index}번째 줄`)),
            },
        })
        const first = await screen.findByRole('article', { name: '숙소' }, PATIENCE)
        expect(await within(first).findByText('짐은 먼저 맡길 수 있다.', undefined, PATIENCE)).toBeTruthy()
        expect(within(first).getByText('숙소 앞')).toBeTruthy()
        expect(within(first).queryByRole('link', { name: '이어서 읽기' })).toBeNull()

        const long = screen.getByRole('article', { name: '오름' })
        expect(await within(long).findByRole('link', { name: '이어서 읽기' }, PATIENCE)).toBeTruthy()
        expect(within(long).queryByText('29번째 줄')).toBeNull()
        expect(within(screen.getByRole('article', { name: '빵집' })).getByText('본문이 없습니다.')).toBeTruthy()
    })
})
