'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { type Chart, RANKS } from '@entities/iidx-rank/catalog/catalog.dto'
import { BarCountList } from '@features/iidx-rank/bar-count-list/bar-count-list'
import { formatCount } from '@shared/ui/format-count'
import { HomeCatalogPanel } from '@widgets/iidx-rank/home-dashboard/home-catalog-panel'

const RANK_ORDER = RANKS.toReversed()

export const HomeGuestRankPanel: FC = () => {
    const t = useTranslations()
    const toItems = (ranks: readonly Chart['normalRank'][]) => {
        const counts = RANK_ORDER.map((rank) => ({ rank, count: ranks.filter((chartRank) => chartRank === rank).length }))
        const maxCount = Math.max(...counts.map(({ count }) => count), 1)

        return counts.map(({ rank, count }) => ({
            id: rank,
            label: rank,
            ratio: count / maxCount,
            value: formatCount(count),
            isMuted: count === 0,
        }))
    }

    return (
        <HomeCatalogPanel title={t('home.rankCountTitle')}>
            {({ charts }) => (
                <div className='grid min-h-0 min-w-0 flex-1 grid-cols-2 gap-4'>
                    <BarCountList title={t('checker.normalModeShort')} items={toItems(charts.map((chart) => chart.normalRank))} />
                    <BarCountList title={t('checker.hardModeShort')} items={toItems(charts.map((chart) => chart.hardRank))} />
                </div>
            )}
        </HomeCatalogPanel>
    )
}
