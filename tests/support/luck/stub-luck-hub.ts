import { mock, spyOn } from 'bun:test'
import type { LottoResult } from '@entities/luck/lotto-result.schema'
import { createDataResponse, createErrorResponse } from '@tests/support/stub-hub'

type Episode = { id: number; drawDate: string | null; isDrawn: boolean }

const HUB_URL = 'http://hub.test'
const RESULTS_PATH = '/api/luck/results/'
const EPISODES_PATH = '/api/luck/episodes'
const MAX_RECENT = 20
const MAX_LIMIT = 100
const MAX_OFFSET = 10_000

export const VISITOR_ADDRESS = '203.0.113.7'

mock.module('next/headers', () => ({
    headers: async () => new Headers({ 'Cookie': 'better-auth.session_token=token', 'X-Forwarded-For': VISITOR_ADDRESS }),
}))

const isBetween = (value: number, first: number, last: number) => Number.isInteger(value) && value >= first && value <= last

/**
 * Answers `fetch` as the lottery API of the hub and keeps the rules that it checks. Import the tested modules dynamically after this file.
 * @param latestEpisode - the episode whose result should be known by now
 */
export const stubLuckHub = (latestEpisode: number) => {
    const originalFetch = globalThis.fetch
    const originalUrl = process.env.HUB_API_URL
    const results = new Map<number, LottoResult>()
    const requests: { path: string; headers: Headers }[] = []
    let episodes: readonly Episode[] = []
    let fail: (() => Response) | null = null

    const rejectInput = () => createErrorResponse(400, 'VALIDATION_ERROR', '거절')

    const answerDraws = (name: string, recent: number) => {
        const latest = name === 'latest'
        const episode = Number(name)
        if ((!latest && !isBetween(episode, 1, 9999)) || !isBetween(recent, 0, MAX_RECENT)) return rejectInput()

        const result = (latest ? (results.get(latestEpisode) ?? results.get(latestEpisode - 1)) : results.get(episode)) ?? null
        const recentResults = result === null ? [] : Array.from({ length: recent }, (_, index) => results.get(result.episodeId - index) ?? []).flat()
        return createDataResponse({ latestEpisode, result, recentResults })
    }

    const answerEpisodes = (limit: number, offset: number) =>
        isBetween(limit, 1, MAX_LIMIT) && isBetween(offset, 0, MAX_OFFSET)
            ? createDataResponse(episodes.slice(offset, offset + limit))
            : rejectInput()

    const answer = async (...[input, init]: Parameters<typeof fetch>) => {
        const url = new URL(input instanceof Request ? input.url : input)
        if (url.origin !== HUB_URL) return originalFetch(input, init)

        const { pathname, search, searchParams } = url
        requests.push({ path: `${pathname}${search}`, headers: new Headers(init?.headers) })
        if (fail !== null) return fail()
        if (pathname === EPISODES_PATH) return answerEpisodes(Number(searchParams.get('limit') ?? 20), Number(searchParams.get('offset') ?? 0))
        if (pathname.startsWith(RESULTS_PATH)) return answerDraws(pathname.slice(RESULTS_PATH.length), Number(searchParams.get('recent') ?? 0))
        return createErrorResponse(404, 'NOT_FOUND', '없음')
    }

    process.env.HUB_API_URL = HUB_URL
    const fetchSpy = spyOn(globalThis, 'fetch').mockImplementation(Object.assign(answer, { preconnect: () => undefined }))

    return {
        requests,
        saveResult: (result: LottoResult) => results.set(result.episodeId, result),
        setEpisodes: (list: readonly Episode[]) => {
            episodes = list
        },
        setFailure: (respond: (() => Response) | null) => {
            fail = respond
        },
        restore: () => {
            fetchSpy.mockRestore()
            if (originalUrl === undefined) delete process.env.HUB_API_URL
            else process.env.HUB_API_URL = originalUrl
        },
    }
}
