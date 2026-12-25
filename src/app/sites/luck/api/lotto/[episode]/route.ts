import { getLottoResult } from '@entities/luck/lotto'
import { HTTP_STATUS } from '@shared/constants/http-status'
import { getCacheHeader } from '@shared/luck/lib/cache-header'
import { getLatestEpisode } from '@shared/luck/lib/episode-schedule'
import { parseEpisode } from '@shared/luck/lib/parse-episode'
import { createJsonError, createPublicRoute } from '@shared/luck/server/public-route'

export {
    respondNotFound as DELETE,
    respondPreflight as OPTIONS,
    respondNotFound as PATCH,
    respondNotFound as POST,
    respondNotFound as PUT,
} from '@shared/luck/server/public-route'

type LottoRouteContext = { params: Promise<{ episode: string }> }

export const GET = createPublicRoute(async (_request, { params }: LottoRouteContext) => {
    const episode = parseEpisode((await params).episode)
    if (episode === null) return createJsonError('유효하지 않은 회차', HTTP_STATUS.BAD_REQUEST)

    const result = await getLottoResult(episode)
    if (result === null) return createJsonError('결과를 찾을 수 없습니다', HTTP_STATUS.NOT_FOUND)

    return Response.json(result, { headers: { 'Cache-Control': getCacheHeader(episode, getLatestEpisode()) } })
})
