import type { LottoResultRepository } from '@repository/lotto-result-repository'
import type { EpisodeRepository } from '@repository/episode-repository'
import type { DhlotteryClient } from '@services/dhlottery-client'
import type { createLruCache } from '@lib/lru-cache'

export type LottoResult = NonNullable<Awaited<ReturnType<LottoResultRepository['findByEpisode']>>>

const LRU_MAX_SIZE = 30

const MAX_EPISODE = 9999
const MAX_BACKFILL = 5

export const createLottoService = (deps: {
    lottoResultRepo: LottoResultRepository
    episodeRepo: EpisodeRepository
    dhlotteryClient: DhlotteryClient
    lruCache: ReturnType<typeof createLruCache<LottoResult>>
}) => {
    const inFlight = new Map<number, Promise<LottoResult | null>>()

    const fetchAndStore = async (episode: number): Promise<LottoResult | null> => {
        const fetched = await deps.dhlotteryClient.fetchResult(episode)
        if (!fetched) {
            return null
        }

        await deps.episodeRepo.insert({ id: episode, isDrawn: false })
        await deps.lottoResultRepo.insert(fetched)
        await deps.episodeRepo.markDrawn(episode, fetched.drawDate)

        const saved = await deps.lottoResultRepo.findByEpisode(episode)
        if (saved) {
            deps.lruCache.set(String(episode), saved)
        }
        return saved ?? null
    }

    const getResult = async (episode: number) => {
        if (!Number.isInteger(episode) || episode < 1 || episode > MAX_EPISODE) {
            return null
        }
        const memCached = deps.lruCache.get(String(episode))
        if (memCached) {
            console.log(`[메모리 캐시] ${episode}회 결과 조회`)
            return memCached
        }

        const dbCached = await deps.lottoResultRepo.findByEpisode(episode)
        if (dbCached) {
            console.log(`[DB 캐시] ${episode}회 결과 조회`)
            deps.lruCache.set(String(episode), dbCached)
            return dbCached
        }

        const pending = inFlight.get(episode)
        if (pending) {
            return pending
        }

        try {
            const promise = fetchAndStore(episode)
            inFlight.set(episode, promise)
            return await promise
        } catch {
            console.error(`[API 에러] ${episode}회 외부 API 호출 실패`)
            return null
        } finally {
            inFlight.delete(episode)
        }
    }

    const getResultsUntil = async (episode: number, count: number) => {
        const firstEpisode = Math.max(episode - count + 1, 1)
        const stored = await deps.lottoResultRepo.findRange(firstEpisode, episode)
        const storedEpisodes = new Set(stored.map(({ episodeId }) => episodeId))
        const expectedEpisodes = Array.from({ length: episode - firstEpisode + 1 }, (_, index) => episode - index)
        const missingEpisodes = expectedEpisodes.filter((expected) => !storedEpisodes.has(expected))
        const backfilled = await Promise.all(missingEpisodes.slice(0, MAX_BACKFILL).map(getResult))
        const results = [...stored, ...backfilled.filter((result) => result !== null)].toSorted((a, b) => b.episodeId - a.episodeId)

        return { results, isComplete: results.length === expectedEpisodes.length }
    }

    return { getResult, getResultsUntil }
}

export type LottoService = ReturnType<typeof createLottoService>
