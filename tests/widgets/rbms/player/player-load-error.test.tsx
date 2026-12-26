import { afterEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import ko from '@shared/rbms/messages/ko.json'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { mockNextIntl } from '@tests/support/next-intl'
import { createDataResponse, createErrorResponse, stubHub } from '@tests/support/stub-hub'
import { RBMS_QUERY_KEY } from '@shared/rbms/query/query-key'

mockNextIntl(ko)
mock.module('@shared/i18n/navigation', () => ({ Link: 'a' }))
mock.module('@features/app-shell/page-frame', () => ({ PageFrame: ({ children }: { children: ReactNode }) => <main>{children}</main> }))

const { PlayerDetail } = await import('@widgets/rbms/player/player-detail')
const { PlayerRating } = await import('@widgets/rbms/player/player-rating')
const { PlayerRecent } = await import('@widgets/rbms/player/player-recent')
const { PlayerStats } = await import('@widgets/rbms/player/player-stats')

const { detail, rating, stats, playDays, recent } = ko.browse.player
const PLAYER_ID = 'alice'
const RECENT_PARAMS = { page: 1, limit: 20 }
const STATS = { total_plays: 7, cleared: 1, lamps: [], scratch_auto_charts: 0 }

const ANSWERS: Record<string, () => Response> = {
    'alice': () => Response.json({ id: PLAYER_ID, name: '아무개', total_plays: 7, rank_points: 0, extra: {} }),
    'rating': () =>
        createDataResponse({
            total: 0,
            normal_total: 0,
            average: 0,
            counted_charts: 0,
            rated_charts: 0,
            chart_limit: 30,
            entries: [],
            candidates: [],
        }),
    'stats': () => createDataResponse(STATS),
    'play-days': () => createDataResponse({ days: [], total_plays: 0, total_ms: 0 }),
    'recent': () => Response.json({ success: true, data: [], pagination: { ...RECENT_PARAMS, total: 0, totalPages: 0 } }),
}

const stubBrokenHub = (broken: string) => {
    const hub = { isBroken: true }
    stubHub(({ path }) => {
        const name = path.split('?')[0].split('/').at(-1) ?? ''
        if (name === broken && hub.isBroken) return createErrorResponse(503, 'SERVICE_UNAVAILABLE', '오류')
        return ANSWERS[name]?.() ?? createDataResponse(null)
    })
    return hub
}

const open = (screenNode: ReactNode, prepare?: (queryClient: QueryClient) => void) => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity, retry: false } } })
    queryClient.setQueryData(RBMS_QUERY_KEY.AUTH.SESSION, null)
    prepare?.(queryClient)
    render(screenNode, { wrapper: createQueryWrapper(queryClient) })
}

afterEach(() => {
    mock.restore()
})

test.each([
    ['플레이어', 'alice', detail.loadError, '@alice', <PlayerDetail key='a' playerId={PLAYER_ID} recentParams={RECENT_PARAMS} />],
    ['실력 수치', 'rating', rating.loadError, rating.empty, <PlayerRating key='b' playerId={PLAYER_ID} />],
    ['통계', 'stats', stats.loadError, stats.totalPlays, <PlayerStats key='c' playerId={PLAYER_ID} />],
    ['플레이 기록', 'recent', recent.loadError, recent.empty, <PlayerRecent key='d' playerId={PLAYER_ID} params={RECENT_PARAMS} />],
] as const)('%s: 다시 불러오면 초점이 불러온 내용에 남는다', async (_name, broken, errorText, loadedText, node) => {
    const hub = stubBrokenHub(broken)
    open(node)
    await screen.findByText(errorText)
    expect(screen.getByText(ko.pages.state.requestFailed)).toBeTruthy()

    hub.isBroken = false
    const button = screen.getByRole('button', { name: ko.pages.shared.retry })
    button.focus()
    fireEvent.click(button)

    const loaded = await screen.findByText(loadedText)
    await waitFor(() => expect(document.activeElement === document.body).toBe(false))
    expect(document.activeElement?.contains(loaded)).toBe(true)
})

test('일별 플레이 시간을 다시 불러오면 초점이 통계에 남는다', async () => {
    const hub = stubBrokenHub('play-days')
    open(<PlayerStats playerId={PLAYER_ID} />, (queryClient) => queryClient.setQueryData(RBMS_QUERY_KEY.PLAYER.STATS(PLAYER_ID), STATS))
    fireEvent.click(screen.getByRole('radio', { name: playDays.title }))
    await screen.findByText(playDays.loadError)

    hub.isBroken = false
    const button = screen.getByRole('button', { name: ko.pages.shared.retry })
    button.focus()
    fireEvent.click(button)

    const loaded = await screen.findByText('최근 0일 동안 기록이 없습니다.')
    await waitFor(() => expect(document.activeElement === document.body).toBe(false))
    expect(document.activeElement?.contains(loaded)).toBe(true)
})
