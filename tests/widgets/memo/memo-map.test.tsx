import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import type { MemoBlock } from '@entities/memo/body/body.schema'
import type { ViewType } from '@entities/memo/database/database.schema'
import { SetLocaleContext } from '@shared/i18n/use-set-locale'
import memoKo from '@shared/memo/messages/ko.json'
import { createMemoFolder, createMemoPage } from '@tests/support/create-memo-page'
import { createMemoProperty, createMemoSource, createMemoView } from '@tests/support/create-memo-source'
import { setUpFakeAppleMaps } from '@tests/support/fake-apple-maps'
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
const createFoundStop = (id: string, title: string, placeId: string) =>
    createMemoPage({ id, title, parentId: 'trip', sourceId: 'rows', position: id, values: { where: { place: { name: title, placeId } } } })
const STATION = {
    id: 'I1',
    name: '서울역',
    formattedAddress: '대한민국 서울특별시 중구 통일로 1',
    coordinate: { latitude: 37.5546, longitude: 126.9707 },
}

const press = (element: HTMLElement) => act(async () => fireEvent.click(element))

const start = async (
    type: ViewType,
    {
        hasPlaces = true,
        blocks = {},
        mapsToken = null,
        rows = ROWS,
    }: { hasPlaces?: boolean; blocks?: Record<string, readonly MemoBlock[]>; mapsToken?: string | null; rows?: typeof ROWS } = {},
) => {
    const path = '/app/p/trip?view=view'
    window.history.replaceState(null, '', path)
    const hub = setUpFakeMemoHub({
        pages: [
            createMemoFolder({ id: 'notes', systemName: 'notes', title: '메모', position: 'a0' }),
            createMemoPage({ id: 'trip', kind: 'database', title: '제주', parentId: 'notes' }),
            ...rows.map((row) => ({ ...row, documentRevision: blocks[row.id] === undefined ? null : 1 })),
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
        mapsToken,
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
    globalThis.mapkit = undefined
    Object.assign(globalThis, { IntersectionObserver: originalIntersectionObserver })
})

describe('지도', () => {
    test('행을 자리에 보이고, 겹치는 행은 모아서 고르게 한다', async () => {
        setUpFakeAppleMaps()
        await start('map', { mapsToken: 'the-token' })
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
        const { opened } = setUpFakeAppleMaps()
        await start('map', { mapsToken: 'the-token' })
        const map = await screen.findByRole('application', { name: '지도' }, PATIENCE)
        await waitFor(() => expect(opened.some(({ isOpen }) => isOpen)).toBe(true), PATIENCE)
        const readShown = () => opened.find(({ isOpen }) => isOpen)?.visibleMapRect
        const firstShown = readShown()
        const readPin = () => map.querySelector<HTMLElement>('[data-slot=map-pin]:last-child')?.style.left
        const first = readPin()
        await act(async () => fireEvent.keyDown(map, { key: 'ArrowRight' }))
        expect(Number.parseFloat(readPin() ?? '')).toBeCloseTo(Number.parseFloat(first ?? '') - 80, 3)
        expect(readShown()?.origin.x).toBeGreaterThan(firstShown?.origin.x ?? 1)
        expect(readShown()?.size).toEqual(firstShown?.size ?? { width: 0, height: 0 })
        await press(screen.getByRole('button', { name: '모두 보이게' }))
        expect(readPin()).toBe(first)
        await press(screen.getByRole('button', { name: '가까이' }))
        expect(readPin()).not.toBe(first)
    })

    test('Apple 지도를 쓸 수 없으면 지도 대신 그렇다고 말한다', async () => {
        const { opened } = setUpFakeAppleMaps()
        await start('map')
        expect(await screen.findByText('지도를 열 수 없습니다', undefined, PATIENCE)).toBeTruthy()
        expect(screen.queryByRole('application', { name: '지도' })).toBeNull()
        expect(opened).toEqual([])
    })

    test('장소 속성이 없으면 만들라고 한다', async () => {
        await start('map', { hasPlaces: false })
        expect(await screen.findByText('장소 속성이 없습니다', undefined, PATIENCE)).toBeTruthy()
    })

    test('찾아서 고른 장소는 번호로 찾아와 보이고, 찾아오지 못한 행은 수를 적는다', async () => {
        const { lookedUp } = setUpFakeAppleMaps({ 서울역: [STATION] })
        await start('map', { mapsToken: 'the-token', rows: [...ROWS, createFoundStop('e', '기차', 'I1'), createFoundStop('f', '사라진 곳', 'I2')] })
        const map = await screen.findByRole('application', { name: '지도' }, PATIENCE)
        expect(await within(map).findByRole('link', { name: '기차' }, PATIENCE)).toBeTruthy()
        expect(await screen.findByText('Apple 지도에서 장소를 가져오지 못한 행 1개는 지도에 없습니다.', undefined, PATIENCE)).toBeTruthy()
        expect(within(map).queryByRole('link', { name: '사라진 곳' })).toBeNull()
        expect(lookedUp.toSorted()).toEqual(['I1', 'I2'])
    })

    test('이름을 찾아 고르면 쓴 이름과 장소의 번호만 저장한다', async () => {
        const { asked, lookedUp } = setUpFakeAppleMaps({ 기차역: [STATION, { ...STATION, id: null, name: '번호가 없는 곳' }] })
        const hub = await start('table', { mapsToken: 'the-token' })
        const row = await screen.findByRole('row', { name: /정하지 않은 곳/ }, PATIENCE)
        await act(async () => fireEvent.doubleClick(row.querySelector('[data-property-id=where]')!))
        const editor = await screen.findByRole('dialog', { name: /장소/ }, PATIENCE)
        const field = within(editor).getByLabelText('이름')
        await act(async () => fireEvent.change(field, { target: { value: '없는 곳' } }))
        expect(asked).toEqual([])
        await press(await within(editor).findByRole('button', { name: '찾기' }, PATIENCE))
        expect(await within(editor).findByText(/찾은 곳이 없습니다/, undefined, PATIENCE)).toBeTruthy()

        await act(async () => fireEvent.change(field, { target: { value: '기차역' } }))
        await act(async () => fireEvent.keyDown(field, { key: 'Enter' }))
        await press(await within(editor).findByRole('button', { name: /중구/ }, PATIENCE))
        expect(asked).toEqual(['없는 곳', '기차역'])
        expect(within(editor).getByText('대한민국 서울특별시 중구 통일로 1')).toBeTruthy()
        expect(within(editor).queryByLabelText('주소')).toBeNull()
        await act(async () => fireEvent.change(field, { target: { value: '' } }))
        await press(within(editor).getByRole('button', { name: '마치기' }))
        await waitFor(() => expect(hub.getPage('d')?.values.where).toEqual({ place: { name: '기차역', placeId: 'I1' } }))
        expect(lookedUp).toEqual([])
        expect(within(row.querySelector<HTMLElement>('[data-property-id=where]')!).getByRole('link').getAttribute('href')).toBe(
            'https://maps.apple.com/place?place-id=I1',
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
        expect(within(cell).getByRole('link').getAttribute('href')).toContain('ll=33.3%2C126.2')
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
