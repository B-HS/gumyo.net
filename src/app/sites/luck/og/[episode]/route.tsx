import { unstable_cache } from 'next/cache'
import { getWinningNumbers } from '@entities/luck/draw'
import { getEpisodeResult } from '@entities/luck/lotto'
import { OgDrawCard, type OgDrawCardProps } from '@features/luck/og/og-draw-card'
import { HTTP_STATUS } from '@shared/constants/http-status'
import { createOgImageResponse } from '@shared/lib/og/create-og-image-response'
import { OG_CACHE_HEADER } from '@shared/luck/lib/cache-header'
import { parseEpisode } from '@shared/luck/lib/parse-episode'
import { createPublicRoute } from '@shared/luck/server/public-route'

export {
    respondNotFound as DELETE,
    respondNotFound as PATCH,
    respondNotFound as POST,
    respondNotFound as PUT,
    respondPreflight as OPTIONS,
} from '@shared/luck/server/public-route'

export const dynamic = 'force-dynamic'

const IMAGE_ENCODING = 'base64'
const IMAGE_REVALIDATE_SECONDS = 604_800

const drawImage = unstable_cache(
    async (props: OgDrawCardProps) => {
        const image = createOgImageResponse(<OgDrawCard {...props} />)
        return Buffer.from(await image.arrayBuffer()).toString(IMAGE_ENCODING)
    },
    ['luck', 'og'],
    { revalidate: IMAGE_REVALIDATE_SECONDS },
)

const createMissingImageResponse = () =>
    new Response('Not Found', {
        status: HTTP_STATUS.NOT_FOUND,
        headers: { 'Content-Type': 'text/plain; charset=UTF-8', 'Cache-Control': 'no-store' },
    })

export const GET = createPublicRoute(async (_request, { params }: { params: Promise<{ episode: string }> }) => {
    const episode = parseEpisode((await params).episode)
    if (episode === null) return createMissingImageResponse()

    const { result } = await getEpisodeResult(episode)
    if (result === null) return createMissingImageResponse()

    const image = await drawImage({ episode, numbers: getWinningNumbers(result), bonusNumber: result.bonusNum, drawDate: result.drawDate })
    return new Response(Buffer.from(image, IMAGE_ENCODING), { headers: { 'Content-Type': 'image/png', 'Cache-Control': OG_CACHE_HEADER } })
})
