import 'server-only'
import { cache } from 'react'
import { lottoDrawsSchema, lottoEpisodesSchema } from '@entities/luck/lotto-result.schema'
import { createApiDataSchema } from '@shared/api/api-envelope'
import { fetchPublic } from '@shared/api/hub-server-fetch'
import type { HubQuery } from '@shared/api/hub-url'
import { RECENT_DRAW_COUNT } from '@shared/luck/constants/lotto'

const LUCK_PATH = '/api/luck'
const RESULT_TIMEOUT_MS = 45_000

const drawsResponseSchema = createApiDataSchema(lottoDrawsSchema)
const episodesResponseSchema = createApiDataSchema(lottoEpisodesSchema)

const fetchDraws = async (draw: number | 'latest', query?: HubQuery) =>
    fetchPublic(`${LUCK_PATH}/results/${draw}`, drawsResponseSchema, { tags: [], isPerVisitor: true, timeoutMs: RESULT_TIMEOUT_MS, query })

/** Reads the newest result, which is the one before the latest episode until that is known, with the recent ones before it. */
export const getNewestDraws = cache(async () => fetchDraws('latest', { recent: RECENT_DRAW_COUNT }))

export const getEpisodeDraws = cache(async (episode: number) => fetchDraws(episode, { recent: RECENT_DRAW_COUNT }))

/** Reads one result without the recent ones, so the hub does not look for missing ones either. */
export const getEpisodeResult = async (episode: number) => {
    const { latestEpisode, result } = await fetchDraws(episode)
    return { latestEpisode, result }
}

export const listEpisodes = async (limit: number, offset: number) =>
    fetchPublic(`${LUCK_PATH}/episodes`, episodesResponseSchema, { tags: [], isPerVisitor: true, query: { limit, offset } })
