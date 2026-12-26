import { afterEach, beforeEach, describe, expect, mock, spyOn, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import type { ComponentProps, FC } from 'react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import ko from '@shared/rbms/messages/ko.json'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { mockNextIntl } from '@tests/support/next-intl'
import { createTableEntry, createTableRecord, createTableSnapshot } from '@tests/support/rbms/table-fixture'
import { createDataResponse, createErrorResponse, stubHub } from '@tests/support/stub-hub'
import type { TableViewer } from '@widgets/rbms/table/table-viewer'

const LinkStub: FC<ComponentProps<'a'>> = (props) => <a {...props} />
let search = ''

mockNextIntl(ko)
mock.module('@shared/i18n/navigation', () => ({
    Link: LinkStub,
    getPathname: ({ href }: { href: string }) => href,
    usePathname: () => '/tables/insane1',
    useRouter: () => ({ push: mock() }),
}))
mock.module('next/navigation', () => ({
    usePathname: () => '/ja/tables/insane1',
    useSearchParams: () => new URLSearchParams(search),
}))

const { TableSnapshotWorkspace } = await import('@widgets/rbms/table/table-snapshot-workspace')

const { workspace, chartDetails } = ko.browse.table
const ZETA = createTableEntry('a1', '1', 'Zeta', { url: 'https://song.example/a', url_diff: 'javascript:alert(1)' })
const DETAIL = createTableSnapshot([
    { level: '1', entries: [ZETA, createTableEntry('a2', '1', 'Alpha')] },
    { level: '2', entries: [createTableEntry('b1', '2', 'Beta')] },
])
const USER = { id: 'user-1', name: '홍길동', email: null, image: null, role: 'user', loginId: 'hong' }
const PLAYER: TableViewer = { status: 'player', userId: USER.id }
const RECORDS_PATH = '/api/fe/tables/insane1/records'

const open = (
    user: typeof USER | (Omit<typeof USER, 'loginId'> & { loginId: null }) | null,
    initialViewer: TableViewer,
    respondRecords = () => createDataResponse({ table_id: 'insane1', records: { [ZETA.md5]: createTableRecord('Hard', 1800) } }),
    respondSession = () => Response.json(user && { user }),
) => {
    const calls = stubHub(({ path }) => {
        if (path === '/api/auth/get-session') return respondSession()
        if (path === RECORDS_PATH) return respondRecords()
        return createDataResponse({ chart: null, ranking: [], tables: [] })
    })
    const Wrapper = createQueryWrapper(new QueryClient({ defaultOptions: { queries: { retry: false } } }))
    render(
        <Wrapper>
            <TooltipProvider>
                <TableSnapshotWorkspace detail={DETAIL} tableUrl='https://bms.example/tables/insane1' initialViewer={initialViewer} />
            </TooltipProvider>
        </Wrapper>,
    )
    return calls
}

const listCards = () => screen.getAllByRole('button', { name: / · ★/ }).map((card) => card.getAttribute('aria-label'))

beforeEach(() => {
    search = ''
    window.history.replaceState(null, '', '/ja/tables/insane1')
})

afterEach(() => {
    mock.restore()
})

describe('누가 보는지', () => {
    test('로그인한 사람의 램프와 진행을 보인다', async () => {
        open(USER, PLAYER)

        expect(await screen.findByRole('button', { name: 'Zeta · artist · ★1 · HARD · AAA-' })).toBeTruthy()
        expect(screen.getByRole('heading', { name: ko.pages.table.progress.title })).toBeTruthy()
        expect(screen.queryByText(workspace.loginPrompt) === null).toBe(true)
    })

    test('비로그인이면 기록을 묻지 않고, 로그인은 언어와 조건이 있는 지금 주소로 돌아온다', async () => {
        search = 'q=zeta'
        const calls = open(null, { status: 'guest' })
        await waitFor(() => expect(calls).toHaveLength(1))

        expect(calls.map(({ path }) => path)).toEqual(['/api/auth/get-session'])
        expect(screen.getByRole('link', { name: workspace.signIn }).getAttribute('href')).toBe(
            `/login?next=${encodeURIComponent('/ja/tables/insane1?q=zeta')}`,
        )
    })

    test('게임 계정이 없으면 기록을 묻지 않고 연결을 안내한다', async () => {
        const calls = open({ ...USER, loginId: null }, { status: 'unlinked' })
        await waitFor(() => expect(calls).toHaveLength(1))

        expect(calls.some(({ path }) => path === RECORDS_PATH)).toBe(false)
        expect(screen.getByText(workspace.connectPrompt)).toBeTruthy()
        expect(screen.getByRole('link', { name: ko.common.shell.connectAccount }).getAttribute('href')).toBe('/connect')
    })

    test('다른 탭에서 로그아웃했으면 앞사람의 램프를 지운다', async () => {
        open(null, PLAYER)

        expect(await screen.findByText(workspace.loginPrompt)).toBeTruthy()
        expect(listCards()).toContain('Zeta · artist · ★1 · NO PLAY')
    })

    test('기록을 읽지 못하면 알리고 표는 그대로 둔다', async () => {
        open(USER, PLAYER, () => createErrorResponse(500, 'INTERNAL_ERROR', '오류'))

        expect(await screen.findByText(workspace.recordsError)).toBeTruthy()
        expect(listCards()).toHaveLength(3)
    })
})

describe('세션을 읽지 못했을 때', () => {
    const failSession = () => Response.json({}, { status: 503 })

    test('서버가 그린 사람의 기록을 그대로 두고 로그인을 권하지 않는다', async () => {
        const calls = open(USER, PLAYER, undefined, failSession)
        await screen.findByRole('button', { name: 'Zeta · artist · ★1 · HARD · AAA-' })
        await waitFor(() => expect(calls.some(({ path }) => path === '/api/auth/get-session')).toBe(true))

        expect(listCards()).toContain('Zeta · artist · ★1 · HARD · AAA-')
        expect(screen.queryByText(workspace.loginPrompt) === null).toBe(true)
    })

    test('서버도 누구인지 몰랐으면 실패를 알리고 다시 시도하게 한다', async () => {
        let respondSession = failSession
        open(USER, { status: 'pending' }, undefined, () => respondSession())

        expect(await screen.findByText(workspace.recordsError)).toBeTruthy()
        expect(screen.queryByText(workspace.loginPrompt) === null).toBe(true)

        respondSession = () => Response.json({ user: USER })
        fireEvent.click(screen.getByRole('button', { name: workspace.retry }))
        expect(await screen.findByRole('button', { name: 'Zeta · artist · ★1 · HARD · AAA-' })).toBeTruthy()
        expect(screen.queryByText(workspace.recordsError) === null).toBe(true)
    })
})

describe('레벨 이동', () => {
    test('뒤로 가기가 조건을 되돌리도록 브라우저가 아니라 앱이 주소에 # 를 더한다', async () => {
        window.history.replaceState(null, '', '/ja/tables/insane1?sort=title')
        open(null, { status: 'guest' })
        const pushState = spyOn(window.history, 'pushState')
        fireEvent.click(screen.getByRole('button', { name: workspace.collapseAll }))

        expect(fireEvent.click(screen.getByRole('link', { name: '★2' }))).toBe(false)
        expect(pushState.mock.calls).toEqual([[null, '', '#lv-2']])
        expect(window.location.href.endsWith('/ja/tables/insane1?sort=title#lv-2')).toBe(true)
        expect(document.activeElement?.id).toBe('lv-2')
        expect(screen.getByRole('button', { name: /^★2/ }).getAttribute('aria-expanded')).toBe('true')
        expect(screen.getByRole('button', { name: /^★1/ }).getAttribute('aria-expanded')).toBe('false')

        fireEvent.click(screen.getByRole('link', { name: '★2' }))
        expect(pushState).toHaveBeenCalledTimes(1)
    })

    test('새 탭으로 여는 누르기는 브라우저에 맡긴다', () => {
        open(null, { status: 'guest' })

        expect(fireEvent.click(screen.getByRole('link', { name: '★2' }), { metaKey: true })).toBe(true)
    })
})

describe('거르기', () => {
    test('좁은 막대에서는 칸을 자르지 않고 창으로 연다. 펴는 폭과 단추가 숨는 폭이 같다', () => {
        open(null, { status: 'guest' })
        const bar = screen.getByRole('search')
        const inlineFields = within(bar).getByRole('group').parentElement

        expect(bar.className).toContain('@container/filter')
        expect(inlineFields?.className).toContain('@5xl/filter:flex')
        expect(within(bar).getByRole('button', { name: workspace.filter }).parentElement?.className).toContain('@5xl/filter:hidden')
    })

    test('치는 대로 거르고 # 를 남긴 채 주소에 적는다', async () => {
        window.history.replaceState(null, '', '/ja/tables/insane1#lv-1')
        open(null, { status: 'guest' })
        fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'zeta' } })

        await waitFor(() => expect(listCards()).toEqual(['Zeta · artist · ★1 · NO PLAY']))
        await waitFor(() => expect(window.location.href.endsWith('/ja/tables/insane1?q=zeta#lv-1')).toBe(true))
    })

    test('맞는 곡이 없으면 빈 화면과 초기화를 보인다', () => {
        search = 'q=none'
        open(null, { status: 'guest' })

        expect(screen.getByText(workspace.emptyTitle)).toBeTruthy()
        fireEvent.click(screen.getByRole('button', { name: workspace.resetFilters }))
        expect(window.location.search).toBe('')
        expect(screen.getByRole<HTMLInputElement>('searchbox').value).toBe('')
    })
})

test('상세 창은 웹 주소만 링크로 만들고, 서버에 없는 차트에는 순위를 걸지 않는다', async () => {
    open(null, { status: 'guest' })
    fireEvent.click(screen.getByRole('button', { name: /^Zeta/ }))
    const dialog = within(await screen.findByRole('dialog', { name: 'Zeta' }))

    expect(await dialog.findByText(chartDetails.noServerRecord)).toBeTruthy()
    expect(dialog.getAllByRole('link').map((link) => link.getAttribute('href'))).toEqual([
        'https://song.example/a',
        `/login?next=${encodeURIComponent('/ja/tables/insane1')}`,
        `/login?next=${encodeURIComponent('/tables/insane1')}`,
    ])
})
