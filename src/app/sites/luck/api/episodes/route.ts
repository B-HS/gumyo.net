import { listEpisodes } from '@entities/luck/lotto'
import { clamp } from '@shared/lib/math'
import { FRESH_CACHE_HEADER } from '@shared/luck/lib/cache-header'
import { createPublicRoute } from '@shared/luck/server/public-route'

export {
    respondNotFound as DELETE,
    respondPreflight as OPTIONS,
    respondNotFound as PATCH,
    respondNotFound as POST,
    respondNotFound as PUT,
} from '@shared/luck/server/public-route'

const DEFAULT_LIMIT = 20
const MAX_LIMIT = 100
const MAX_OFFSET = 10_000

const readInteger = (value: string | null, fallback: number) => {
    const parsed = Number(value || fallback)
    return Number.isFinite(parsed) ? Math.trunc(parsed) : fallback
}

export const GET = createPublicRoute(async (request) => {
    const { searchParams } = new URL(request.url)
    const limit = clamp(readInteger(searchParams.get('limit'), DEFAULT_LIMIT), 1, MAX_LIMIT)
    const offset = clamp(readInteger(searchParams.get('offset'), 0), 0, MAX_OFFSET)

    return Response.json(await listEpisodes(limit, offset), { headers: { 'Cache-Control': FRESH_CACHE_HEADER } })
})
