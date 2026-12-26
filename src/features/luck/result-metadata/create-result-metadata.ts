import { getWinningNumbers } from '@entities/luck/draw'
import { SITES } from '@shared/constants/site'
import { createPageMetadata } from '@shared/lib/seo/create-page-metadata'
import type { LottoResult } from '@entities/luck/lotto-result.schema'
import { getSiteOrigin } from '@shared/server/site-origin'

const IMAGE_SIZE = { width: 1200, height: 630 } as const

export const createResultMetadata = (result: LottoResult) => {
    const { episodeId, bonusNum } = result
    const heading = `제 ${episodeId}회 추첨결과`

    return createPageMetadata('luck', {
        path: `/episode/${episodeId}`,
        title: { absolute: `${heading} - ${SITES.luck.name}` },
        description: `${getWinningNumbers(result).join(', ')} + ${bonusNum}`,
        image: { url: `${getSiteOrigin('luck')}/og/${episodeId}`, ...IMAGE_SIZE, alt: heading },
    })
}
