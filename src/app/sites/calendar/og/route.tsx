import { OgFact } from '@features/og/og-fact'
import { OgFrame } from '@features/og/og-frame'
import { OG_FRAME_LAYOUT } from '@features/og/og-frame-layout.constant'
import { CALENDAR_DESCRIPTION } from '@shared/calendar/constants/site-description'
import { getSiteConfig } from '@shared/constants/site'
import { createOgImageResponse } from '@shared/lib/og/create-og-image-response'
import { OG_IMAGE_SIZE } from '@shared/lib/og/og-image-size.constant'
import { OG_THEME } from '@shared/lib/og/og-theme.constant'

const SITE_FONT_SIZE = 20
const { name, origin } = getSiteConfig('calendar')

export const GET = () =>
    createOgImageResponse(
        <OgFrame
            brand={name}
            size={OG_IMAGE_SIZE.card}
            layout={OG_FRAME_LAYOUT.card}
            eyebrow='CalDAV · ICS'
            kind='CALENDAR'
            title={name}
            excerpt={CALENDAR_DESCRIPTION}
            facts={[
                <OgFact key='standard' label='STANDARD' isFirst>
                    CalDAV · ICS
                </OgFact>,
                <OgFact key='site' label='SITE' width={OG_THEME.END_CELL_WIDTH} valueFontSize={SITE_FONT_SIZE}>
                    {new URL(origin).hostname}
                </OgFact>,
            ]}
        />,
    )
