import type { FC } from 'react'
import type { ArticleSummary } from '@entities/trender/article/article.schema'
import { VENDOR_LABEL, VENDOR_ORDER } from '@shared/trender/constants/vendor'
import { FactTiles } from '@shared/ui/fact-tiles'
import { formatCount } from '@shared/ui/format-count'

/** Recent article counts of every company. The hub leaves out companies without articles, so they show 0. */
export const VendorTiles: FC<Pick<ArticleSummary, 'vendorCounts'>> = ({ vendorCounts }) => (
    <FactTiles
        size='key'
        className='grid-cols-2 border-b sm:grid-cols-5'
        items={VENDOR_ORDER.map((vendor) => {
            const count = vendorCounts.find((item) => item.vendor === vendor)?.count ?? 0

            return {
                id: vendor,
                label: VENDOR_LABEL[vendor],
                value: formatCount(count),
                isMuted: count === 0,
                href: `/vendor/${vendor}`,
                className: 'max-sm:last:col-span-2',
            }
        })}
    />
)
