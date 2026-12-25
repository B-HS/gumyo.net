import 'server-only'
import { createFetchQueue } from '@entities/luck/create-fetch-queue'
import type { DhlotteryClient } from '@entities/luck/dhlottery-client'
import type { LottoRepository } from '@entities/luck/lotto-repository'
import { MAX_EPISODE } from '@shared/luck/constants/lotto'
import { hasDrawStarted } from '@shared/luck/lib/episode-schedule'
import type { LottoResult } from '@shared/luck/server/db/schema'
import type { createLruCache } from '@shared/luck/server/lru-cache'

type LottoServiceDeps = {
    repository: Pick<LottoRepository, 'findResult' | 'findResults' | 'saveResult'>
    client: DhlotteryClient
    cache: ReturnType<typeof createLruCache<LottoResult>>
    now?: () => Date
}

const MAX_CONCURRENT_FETCHES = 5
const MAX_BACKFILL_COUNT = 5
const RETRY_INTERVAL_MS = 30_000
const MAX_LOG_LENGTH = 200
const WHITESPACE = /\s+/g

const logFailure = (episode: number, step: string, error: unknown) => {
    const cause = error instanceof Error && error.cause instanceof Error ? error.cause : error
    console.error(`[luck] ${episode}회 ${step} 실패: ${String(cause)}`.replace(WHITESPACE, ' ').slice(0, MAX_LOG_LENGTH))
}

export const createLottoService = ({ repository, client, cache, now = () => new Date() }: LottoServiceDeps) => {
    const inFlight = new Map<number, Promise<LottoResult | null>>()
    const lastFetchTimes = new Map<number, number>()
    const queue = createFetchQueue(MAX_CONCURRENT_FETCHES)

    const canFetch = (episode: number) => {
        const currentTime = now()
        const lastFetchTime = lastFetchTimes.get(episode) ?? Number.NEGATIVE_INFINITY
        return hasDrawStarted(episode, currentTime) && currentTime.getTime() - lastFetchTime >= RETRY_INTERVAL_MS
    }

    const remember = (result: LottoResult) => {
        cache.set(String(result.episodeId), result)
        return result
    }

    const fetchResult = async (episode: number) => {
        try {
            return await queue.run(() => {
                lastFetchTimes.set(episode, now().getTime())
                return client.fetchResult(episode)
            })
        } catch (error) {
            logFailure(episode, '외부 조회', error)
            return null
        }
    }

    const fetchAndSave = async (episode: number) => {
        const fetched = await fetchResult(episode)
        if (fetched === null) return null

        try {
            const saved = remember(await repository.saveResult(fetched))
            lastFetchTimes.delete(episode)
            return saved
        } catch (error) {
            logFailure(episode, '저장', error)
            return null
        }
    }

    const loadResult = async (episode: number) => {
        const stored = await repository.findResult(episode)
        if (stored) return remember(stored)
        return canFetch(episode) ? fetchAndSave(episode) : null
    }

    const shareInFlight = (episode: number, load: (episode: number) => Promise<LottoResult | null>) => {
        const promise = load(episode).finally(() => inFlight.delete(episode))
        inFlight.set(episode, promise)
        return promise
    }

    const getResult = async (episode: number) => {
        if (!Number.isInteger(episode) || episode < 1 || episode > MAX_EPISODE) return null
        return cache.get(String(episode)) ?? inFlight.get(episode) ?? shareInFlight(episode, loadResult)
    }

    const backfillResult = async (episode: number) => {
        const known = cache.get(String(episode)) ?? inFlight.get(episode)
        if (known) return known
        return queue.hasRoom() && canFetch(episode) ? shareInFlight(episode, fetchAndSave) : null
    }

    const getResultsUntil = async (episode: number, count: number) => {
        const firstEpisode = Math.max(episode - count + 1, 1)
        const stored = await repository.findResults(firstEpisode, episode)
        const storedEpisodes = new Set(stored.map(({ episodeId }) => episodeId))
        const missingEpisodes = Array.from({ length: episode - firstEpisode + 1 }, (_, index) => episode - index).filter(
            (expected) => !storedEpisodes.has(expected),
        )
        const backfilled = await Promise.all(missingEpisodes.slice(0, MAX_BACKFILL_COUNT).map(backfillResult))
        return [...stored, ...backfilled.filter((result) => result !== null)].toSorted((a, b) => b.episodeId - a.episodeId)
    }

    return { getResult, getResultsUntil }
}
