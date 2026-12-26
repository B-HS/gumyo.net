'use client'

import { useQuery } from '@tanstack/react-query'
import { useLocale, useTranslations } from 'next-intl'
import { type FC, useRef } from 'react'
import { Skeleton } from '@sharpening/core/components/skeleton'
import { chartLeaderboardQueryOptions } from '@entities/rbms/chart/chart.query-options'
import type { ChartLeaderboardParams } from '@entities/rbms/chart/chart.schema'
import type { ScoreRecord } from '@entities/rbms/score/score.schema'
import { PageFrame } from '@features/app-shell/page-frame'
import { RbmsLoadError } from '@features/rbms/load-error/rbms-load-error'
import { PageContent } from '@features/rbms/page-content/page-content'
import { ScratchAutoToggle } from '@features/rbms/scratch-auto/scratch-auto-toggle'
import { SectionFootnote } from '@features/rbms/section-footnote/section-footnote'
import { useSearchNavigation } from '@shared/hooks/use-search-navigation'
import { getPathname } from '@shared/i18n/navigation'
import { createSearch } from '@shared/lib/search-params'
import { displayLampRank, lampLabel } from '@shared/rbms/constants/clear-lamp'
import { getChartPath } from '@shared/rbms/constants/route'
import { INCLUDE_SCRATCH_AUTO_PARAM } from '@shared/rbms/constants/scratch-auto'
import { formatChartTitle } from '@shared/rbms/lib/format'
import { writeIncludeScratchAutoParam } from '@shared/rbms/lib/scratch-auto-param'
import { isNotFoundError } from '@shared/rbms/query/fetch-query-or-not-found'
import { EmptyState } from '@shared/ui/empty-state'
import { FactTiles } from '@shared/ui/fact-tiles'
import { formatCount } from '@shared/ui/format-count'
import { LoadingRegion } from '@shared/ui/loading-region'
import { RefreshRegion } from '@shared/ui/refresh-region'
import { Section } from '@shared/ui/section'
import { AddToFolderMenu } from '@widgets/rbms/add-to-folder-menu/add-to-folder-menu'
import { ChartNotFound } from '@widgets/rbms/charts/chart-not-found'
import { ChartOverview } from '@widgets/rbms/charts/chart-overview'
import { ChartRankingTable } from '@widgets/rbms/charts/chart-ranking-table'

export type ChartDetailProps = { hash: string; params: ChartLeaderboardParams }

type BestLamp = Pick<ScoreRecord, 'clear' | 'assist_grade'>

const NO_LAMP: BestLamp = { clear: 'NoPlay', assist_grade: 0 }

const pickBetterLamp = (best: BestLamp, row: BestLamp) =>
    displayLampRank(row.clear, row.assist_grade) > displayLampRank(best.clear, best.assist_grade) ? row : best

export const ChartDetail: FC<ChartDetailProps> = ({ hash, params }) => {
    const contentRef = useRef<HTMLDivElement>(null)

    const t = useTranslations('browse.chart')
    const tShared = useTranslations('pages.shared')
    const locale = useLocale()
    const { isPending: isNavigating, navigate } = useSearchNavigation()
    const { data, error, refetch } = useQuery(chartLeaderboardQueryOptions(hash, params))

    const handleScratchAutoChange = (isIncluded: boolean) =>
        navigate(
            getPathname({
                href: `${getChartPath(hash)}${createSearch({ [INCLUDE_SCRATCH_AUTO_PARAM]: writeIncludeScratchAutoParam(isIncluded) })}`,
                locale,
            }),
        )

    if (data?.chart === null || (data === undefined && isNotFoundError(error))) return <ChartNotFound />

    if (data === undefined)
        return (
            <PageFrame title={t('pageTitle')}>
                <PageContent ref={contentRef}>
                    {error ? (
                        <RbmsLoadError variant='page' title={t('loadError')} nextFocusRef={contentRef} onRetry={refetch} />
                    ) : (
                        <LoadingRegion label={tShared('loading')} className='flex flex-col gap-2 p-3.5'>
                            <Skeleton className='h-6 w-64 max-w-full' />
                            <Skeleton className='h-4 w-40' />
                            <Skeleton className='h-60 w-full' />
                        </LoadingRegion>
                    )}
                </PageContent>
            </PageFrame>
        )

    const { chart, ranking, tables } = data

    const [firstTable] = tables
    const folderLevel = firstTable ? `${firstTable.symbol}${firstTable.level}` : chart.level?.toString()
    const bestLamp = ranking.reduce(pickBetterLamp, NO_LAMP)
    const tiles = [
        { id: 'best-ex', label: t('stats.bestEx'), value: formatCount(Math.max(0, ...ranking.map((row) => row.ex_score))) },
        { id: 'best-lamp', label: t('stats.bestLamp'), value: lampLabel(bestLamp.clear, bestLamp.assist_grade) },
        {
            id: 'players',
            label: t('stats.rankedPlayers'),
            value: formatCount(new Set(ranking.map(({ player }) => player.id)).size),
            hint: t('stats.scopeHint'),
        },
        { id: 'shown', label: t('stats.shown'), value: formatCount(ranking.length), hint: t('stats.scopeHint') },
    ]

    return (
        <PageFrame
            title={formatChartTitle(chart, tShared('untitled'))}
            description={chart.artist || undefined}
            end={
                <AddToFolderMenu
                    placement='bar'
                    md5={chart.md5}
                    sha256={chart.sha256}
                    title={chart.title}
                    artist={chart.artist}
                    level={folderLevel}
                />
            }>
            <PageContent ref={contentRef}>
                <ChartOverview chart={chart} tables={tables} />
                <FactTiles size='value' items={tiles} className='grid-cols-2 border-b md:grid-cols-4' />
                <Section
                    title={t('ranking')}
                    end={
                        <ScratchAutoToggle placement='section' isIncluded={params.include_scratch_auto} onIncludedChange={handleScratchAutoChange} />
                    }
                    foot={<SectionFootnote>{t('footnote')}</SectionFootnote>}>
                    <RefreshRegion isRefreshing={isNavigating}>
                        {ranking.length === 0 ? (
                            <EmptyState size='section' title={t('emptyTitle')} description={t('emptyDescription')} />
                        ) : (
                            <ChartRankingTable ranking={ranking} />
                        )}
                    </RefreshRegion>
                </Section>
            </PageContent>
        </PageFrame>
    )
}
