import { afterEach, describe, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { fireEvent, render, screen, within } from '@testing-library/react'
import type { ComponentProps, FC } from 'react'
import { PAGE_NAV_TEXT } from '@shared/constants/page-nav-text'
import ko from '@shared/rbms/messages/ko.json'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { mockNextIntl } from '@tests/support/next-intl'
import { createErrorResponse, stubHub } from '@tests/support/stub-hub'
import type { Activity } from '@entities/rbms/activity/activity.schema'
import type { PlayerPlayDays, PlayerRating } from '@entities/rbms/player/player.schema'
import { RBMS_QUERY_KEY } from '@shared/rbms/query/query-key'

const LinkStub: FC<ComponentProps<'a'> & { scroll?: boolean; prefetch?: boolean }> = ({ scroll, prefetch, ...props }) => (
    <a data-scroll={scroll} data-prefetch={prefetch} {...props} />
)

mockNextIntl(ko)
mock.module('@shared/i18n/navigation', () => ({ Link: LinkStub }))

const { PlayerRating: RatingPanel } = await import('@widgets/rbms/player/player-rating')
const { PlayerRecent } = await import('@widgets/rbms/player/player-recent')
const { PlayerStats } = await import('@widgets/rbms/player/player-stats')

const { rating: ratingText, stats: statsText, playDays: playDaysText, recent: recentText } = ko.browse.player
const { PLAYER, AUTH } = RBMS_QUERY_KEY
const PLAYER_ID = 'alice'
const LIMIT = 20
const DAY_COUNT = 30
const DAY_MS = 86_400_000
const MINUTE_MS = 60_000
const BEST = { clear: 'Hard', assist_grade: 0, ex_score: 1600, total_notes: 900, minbp: 12, scratch_auto: false } as const

const RATING: PlayerRating = {
    total: 27.44,
    normal_total: 16.5,
    average: 13.72,
    counted_charts: 2,
    rated_charts: 2,
    chart_limit: 30,
    entries: [
        { md5: 'a'.repeat(32), title: '센 곡', artist: 'A', level: '★12', points: { level: 12, score: 2, lamp: 1, total: 15 }, best: BEST },
        {
            md5: 'b'.repeat(32),
            title: '약한 곡',
            artist: 'B',
            level: 'sl8',
            points: { level: 13.5, score: -1.06, lamp: 0, total: 12.44 },
            best: { ...BEST, clear: 'Easy', scratch_auto: true },
        },
    ],
    candidates: [
        { md5: 'c'.repeat(32), title: '처음 보는 곡', artist: 'C', level: '★13', step: { kind: 'lamp', lamp: 'Easy' }, gain: 12, best: null },
        { md5: 'a'.repeat(32), title: '센 곡', artist: 'A', level: '★12', step: { kind: 'rank', rank: 'AAA' }, gain: 0.5, best: BEST },
    ],
}

const createClient = () => new QueryClient({ defaultOptions: { queries: { staleTime: Infinity, retry: false } } })

const listRows = (name: string) => within(screen.getByRole('list', { name })).getAllByRole('listitem')

afterEach(() => {
    mock.restore()
})

describe('실력 수치', () => {
    const open = (rating?: PlayerRating) => {
        const queryClient = createClient()
        if (rating) queryClient.setQueryData(PLAYER.RATING(PLAYER_ID), rating)
        return render(<RatingPanel playerId={PLAYER_ID} />, { wrapper: createQueryWrapper(queryClient) })
    }

    test('합계와 평균을 보이고 곡마다 레벨, 점수, 램프의 몫을 적는다', () => {
        open(RATING)
        const [first, second] = listRows(ratingText.countedLabel)

        expect(screen.getByText('27.44')).toBeTruthy()
        expect(screen.getByText('★13.72')).toBeTruthy()
        expect(screen.getByText('상위 30곡 중 2곡까지 합산')).toBeTruthy()
        expect(first.textContent).toContain('레벨 12 · 점수 +2.00 · 램프 +1.00')
        expect(first.textContent).toContain('AAA- · 88.89%')
        expect(second.textContent).toContain('점수 -1.06 · 램프 0.00')
        expect(within(first).getByRole('link', { name: '센 곡' }).getAttribute('href')).toBe(`/charts/${'a'.repeat(32)}`)
    })

    test('올리기 좋은 곡으로 바꾸면 할 일과 오를 만큼을 보인다', () => {
        open(RATING)
        fireEvent.click(screen.getByRole('radio', { name: ratingText.candidatesTab }))
        const [first, second] = listRows(ratingText.candidatesLabel)

        expect(screen.getByRole('heading', { name: ratingText.candidatesTab })).toBeTruthy()
        expect(first.textContent).toContain('+12.00EASY 클리어하면')
        expect(first.textContent).toContain(ratingText.unplayed)
        expect(second.textContent).toContain('AAA 등급이면')
    })

    test('합산할 곡이 없는 것과 읽지 못한 것을 다르게 보인다', async () => {
        const view = open({ ...RATING, counted_charts: 0, entries: [], candidates: [] })
        expect(screen.getByText(ratingText.empty)).toBeTruthy()
        view.unmount()

        stubHub(() => createErrorResponse(500, 'INTERNAL_ERROR', '오류'))
        open()
        expect(await screen.findByText(ratingText.loadError)).toBeTruthy()
        expect(screen.queryByText(ratingText.empty) === null).toBe(true)
    })
})

describe('통계', () => {
    const createPlayDays = (played: Record<number, { plays: number; minutes: number }>): PlayerPlayDays => {
        const days = Array.from({ length: DAY_COUNT }, (_, index) => ({
            date: new Date(Date.UTC(2026, 9, 4) + index * DAY_MS).toISOString().slice(0, 10),
            plays: played[index]?.plays ?? 0,
            play_ms: (played[index]?.minutes ?? 0) * MINUTE_MS,
        }))
        return {
            days,
            total_plays: days.reduce((sum, { plays }) => sum + plays, 0),
            total_ms: days.reduce((sum, { play_ms }) => sum + play_ms, 0),
        }
    }

    const open = (playDays: PlayerPlayDays) => {
        const queryClient = createClient()
        const calls = stubHub(() => Response.json({ success: true, data: playDays }))
        queryClient.setQueryData(PLAYER.STATS(PLAYER_ID), {
            total_plays: 2000,
            cleared: 900,
            lamps: [{ clear: 'Hard', assist_grade: 0, count: 1234 }],
            scratch_auto_charts: 0,
        })
        render(<PlayerStats playerId={PLAYER_ID} />, { wrapper: createQueryWrapper(queryClient) })
        return calls
    }

    const showPlayDays = () => fireEvent.click(screen.getByRole('radio', { name: playDaysText.title }))

    test('일별 플레이 시간은 고른 뒤에만 읽어 그래프와 표로 보인다', async () => {
        const calls = open(createPlayDays({ 28: { plays: 2, minutes: 65 }, 29: { plays: 3, minutes: 7 } }))
        expect(screen.getByRole('heading', { name: statsText.lampTitle })).toBeTruthy()
        expect(screen.getByText('72.93%')).toBeTruthy()
        expect(calls).toHaveLength(0)

        showPlayDays()
        const chart = await screen.findByRole('list', { name: '최근 30일 일별 플레이 시간 그래프' })
        expect(within(chart).getAllByRole('img')).toHaveLength(DAY_COUNT)
        expect(screen.getByRole('img', { name: '2026.11.01 · 추정 1:05' })).toBeTruthy()
        expect(screen.getByText('최근 30일 합계 1:12')).toBeTruthy()
        expect(screen.getAllByRole('row').map((row) => [...row.querySelectorAll('th, td')].map(({ textContent }) => textContent))).toEqual([
            [playDaysText.columnDate, playDaysText.columnPlays, playDaysText.columnTime],
            ['2026.11.02', '3', '0:07'],
            ['2026.11.01', '2', '1:05'],
        ])
        expect(calls.map(({ path }) => path)).toEqual(['/api/fe/players/alice/play-days'])
    })

    test('기록이 없는 기간은 표 대신 안내를 보인다', async () => {
        open(createPlayDays({}))
        showPlayDays()

        expect(await screen.findByText('최근 30일 동안 기록이 없습니다.')).toBeTruthy()
        expect(screen.queryAllByRole('row')).toHaveLength(0)
    })
})

describe('플레이 기록', () => {
    const createPlay = (title: string): Activity => ({
        score_id: 'sc_1',
        player: { id: PLAYER_ID },
        player_name: 'Alice',
        clear: 'LightAssistEasy',
        assist_grade: 3,
        ex_score: 1200,
        minbp: 4,
        max_combo: 300,
        played_at: Date.UTC(2026, 0, 1),
        scratch_auto: true,
        chart: { md5: 'b'.repeat(32), sha256: 'a'.repeat(64), title, artist: '작곡가', level: 12 },
    })

    const open = ({ page = 1, total, plays, loginId = null }: { page?: number; total: number; plays: Activity[]; loginId?: string | null }) => {
        const params = { page, limit: LIMIT }
        const queryClient = createClient()
        const user = { id: 'user-1', name: 'A', email: null, image: null, role: 'user', loginId }
        queryClient.setQueryData(AUTH.SESSION, loginId === null ? null : { user })
        queryClient.setQueryData(PLAYER.RECENT(PLAYER_ID, params), {
            data: plays,
            pagination: { ...params, total, totalPages: Math.ceil(total / LIMIT) },
        })
        return render(<PlayerRecent playerId={PLAYER_ID} params={params} />, { wrapper: createQueryWrapper(queryClient) })
    }

    const readHref = (name: string) => screen.getByRole('link', { name }).getAttribute('href')

    test('전체 판 수를 보이고 첫 쪽의 주소에는 쪽 번호가 없다', () => {
        open({ page: 2, total: 41, plays: [createPlay('둘째 쪽의 곡')] })

        expect(screen.getByText('41판')).toBeTruthy()
        expect(readHref('둘째 쪽의 곡')).toBe(`/charts/${'a'.repeat(64)}`)
        expect(readHref(PAGE_NAV_TEXT.ko.next)).toBe('/players/alice?page=3')
        expect(readHref(PAGE_NAV_TEXT.ko.previous)).toBe('/players/alice')
        expect(screen.getByRole('link', { name: PAGE_NAV_TEXT.ko.next }).dataset.scroll).toBe('false')
    })

    test('기록이 없으면 쪽 이동을 그리지 않는다', () => {
        open({ total: 0, plays: [] })

        expect(screen.getByText(recentText.empty)).toBeTruthy()
        expect(screen.queryByRole('navigation') === null).toBe(true)
    })

    test('끝을 넘긴 쪽에서는 마지막 쪽으로 갈 수 있다', () => {
        open({ page: 9, total: 41, plays: [] })

        expect(screen.getByText(recentText.pageEmpty)).toBeTruthy()
        expect(readHref(recentText.lastPage)).toBe('/players/alice?page=3')
    })

    test('제목이 없는 곡도 이름이 있는 링크다', () => {
        open({ total: 1, plays: [createPlay('')] })

        expect(readHref(`${ko.pages.shared.untitled} aaaaaaaa…`)).toBe(`/charts/${'a'.repeat(64)}`)
    })

    test('판 코치는 본인에게만 보인다', () => {
        const view = open({ total: 1, plays: [createPlay('곡')], loginId: 'bob' })
        expect(screen.queryByRole('link', { name: recentText.coach }) === null).toBe(true)
        view.unmount()

        open({ total: 1, plays: [createPlay('곡')], loginId: PLAYER_ID })
        expect(readHref(recentText.coach)).toBe('/ai/plays/sc_1')
    })
})
