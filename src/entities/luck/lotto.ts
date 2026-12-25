import 'server-only'
import { cache } from 'react'
import { createDhlotteryClient } from '@entities/luck/dhlottery-client'
import { createLottoRepository } from '@entities/luck/lotto-repository'
import { createLottoService } from '@entities/luck/lotto-service'
import { RECENT_DRAW_COUNT } from '@shared/luck/constants/lotto'
import { getLatestEpisode } from '@shared/luck/lib/episode-schedule'
import { getLuckDb } from '@shared/luck/server/db/get-db'
import type { LottoResult } from '@shared/luck/server/db/schema'
import { createLruCache } from '@shared/luck/server/lru-cache'

const MAX_CACHED_RESULTS = 30

const createLotto = () => {
    const repository = createLottoRepository(getLuckDb())
    const service = createLottoService({
        repository,
        client: createDhlotteryClient((url, init) => fetch(url, init)),
        cache: createLruCache<LottoResult>(MAX_CACHED_RESULTS),
    })
    return { repository, service }
}

let lotto: ReturnType<typeof createLotto> | null = null

const getLotto = () => {
    lotto ??= createLotto()
    return lotto
}

export const getLottoResult = cache(async (episode: number) => getLotto().service.getResult(episode))

export const getRecentResults = async (episode: number) => getLotto().service.getResultsUntil(episode, RECENT_DRAW_COUNT)

export const getNewestResult = async () => {
    const latestEpisode = getLatestEpisode()
    const result = (await getLottoResult(latestEpisode)) ?? (await getLottoResult(latestEpisode - 1))
    return { latestEpisode, result }
}

export const listEpisodes = async (limit: number, offset: number) => getLotto().repository.listEpisodes(limit, offset)
