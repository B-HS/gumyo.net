import { OgFact } from '@features/og/og-fact'
import { OgFrame } from '@features/og/og-frame'
import { OG_FRAME_LAYOUT } from '@features/og/og-frame-layout.constant'
import { getSiteConfig } from '@shared/constants/site'
import { createOgImageResponse } from '@shared/lib/og/create-og-image-response'
import { OG_IMAGE_SIZE } from '@shared/lib/og/og-image-size.constant'
import { OG_THEME } from '@shared/lib/og/og-theme.constant'

const SITE_FONT_SIZE = 20
const GAME = 'beatmania IIDX'
const EXCERPT = 'SP LEVEL 12 difficulty table, clear lamps and profiles'
const { name, origin } = getSiteConfig('iidx-rank')

export const GET = () =>
    createOgImageResponse(
        <OgFrame
            brand={name}
            size={OG_IMAGE_SIZE.card}
            layout={OG_FRAME_LAYOUT.card}
            eyebrow={GAME}
            kind='TABLE'
            title={name}
            excerpt={EXCERPT}
            facts={[
                <OgFact key='game' label='GAME' isFirst>
                    {GAME}
                </OgFact>,
                <OgFact key='site' label='SITE' width={OG_THEME.END_CELL_WIDTH} valueFontSize={SITE_FONT_SIZE}>
                    {new URL(origin).hostname}
                </OgFact>,
            ]}
        />,
    )
