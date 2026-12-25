import type { FC } from 'react'
import { OgFact } from '@features/og/og-fact'
import { OgFrame } from '@features/og/og-frame'
import { OG_FRAME_LAYOUT } from '@features/og/og-frame-layout.constant'
import { formatDateOnlyRange } from '@shared/lib/date-only'
import { formatLinkHost } from '@shared/lib/format-link-host'
import { OG_IMAGE_SIZE } from '@shared/lib/og/og-image-size.constant'
import { OG_THEME } from '@shared/lib/og/og-theme.constant'
import { getSiteOrigin } from '@shared/server/site-origin'

type TripOgCardProps = { trip: { title: string; destination: string; startDate: string; endDate: string } | null }

const BRAND = 'TRIP'
const FACT_LABEL = { PERIOD: 'PERIOD', SITE: 'SITE' } as const
const FALLBACK = { TITLE: 'Trip', DESTINATION: 'Travel itinerary', EXCERPT: 'Public travel notes' } as const

export const TripOgCard: FC<TripOgCardProps> = ({ trip }) => (
    <OgFrame
        brand={BRAND}
        size={OG_IMAGE_SIZE.card}
        layout={OG_FRAME_LAYOUT.card}
        eyebrow={trip?.destination ?? FALLBACK.DESTINATION}
        kind={BRAND}
        title={trip?.title ?? FALLBACK.TITLE}
        excerpt={trip === null ? FALLBACK.EXCERPT : ''}
        facts={[
            ...(trip === null
                ? []
                : [
                      <OgFact key={FACT_LABEL.PERIOD} label={FACT_LABEL.PERIOD} isFirst>
                          {formatDateOnlyRange(trip)}
                      </OgFact>,
                  ]),
            <OgFact key={FACT_LABEL.SITE} label={FACT_LABEL.SITE} width={trip === null ? undefined : OG_THEME.END_CELL_WIDTH} isFirst={trip === null}>
                {formatLinkHost(getSiteOrigin('trip'))}
            </OgFact>,
        ]}
    />
)
