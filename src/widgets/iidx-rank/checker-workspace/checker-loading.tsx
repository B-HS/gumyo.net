'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Skeleton } from '@sharpening/core/components/skeleton'
import { Typography } from '@sharpening/core/components/typography'
import type { Chart } from '@entities/iidx-rank/catalog/catalog.dto'
import type { DisplayPreferencesInput } from '@entities/iidx-rank/preferences/preferences.dto'
import { countActiveFilters } from '@features/iidx-rank/checker-filters/filter-charts'
import { ChartRankSkeleton } from '@features/iidx-rank/checker-skeleton/chart-rank-skeleton'
import { CheckerSidebarSkeleton } from '@features/iidx-rank/checker-skeleton/checker-sidebar-skeleton'
import type { CheckerMode } from '@shared/iidx-rank/constants/checker'
import { useCheckerView } from '@shared/iidx-rank/hooks/use-checker-view'
import { LoadingRegion } from '@shared/ui/loading-region'
import { ShellSidebarPortal } from '@widgets/iidx-rank/app-shell/shell-sidebar-portal'
import { CheckerListFrame } from '@widgets/iidx-rank/checker-workspace/checker-list-frame'
import { CheckerToolbar } from '@widgets/iidx-rank/checker-toolbar/checker-toolbar'

export type CheckerLoadingCatalog = {
    chartCount: number
    sections: Record<CheckerMode, { rank: Chart['normalRank']; standardCount: number; personalCount: number }[]>
}

type CheckerLoadingProps = { catalog?: CheckerLoadingCatalog; versionDisplay?: DisplayPreferencesInput['versionDisplay'] }

const doNothing = () => undefined

export const CheckerLoading: FC<CheckerLoadingProps> = ({ catalog, versionDisplay }) => {
    const t = useTranslations()
    const { view, updateView, resetFilters } = useCheckerView()

    const resultCount = countActiveFilters(view) === 0 ? catalog?.chartCount : undefined

    return (
        <>
            <ShellSidebarPortal>
                <CheckerSidebarSkeleton />
            </ShellSidebarPortal>
            <div data-slot='checker-loading' className='flex min-w-0 flex-1 flex-col md:min-h-0'>
                <CheckerToolbar
                    isLoading
                    view={view}
                    resultCount={resultCount}
                    onViewChange={updateView}
                    onResetFilters={resetFilters}
                    onOpenFilters={doNothing}
                    onOpenSettings={doNothing}
                />
                <CheckerListFrame>
                    <LoadingRegion label={t('ui.loading')}>
                        <Typography asChild variant='muted' className='flex h-8 items-center border-b border-border px-3.5 tabular-nums sm:hidden'>
                            <div>
                                {catalog && resultCount !== undefined ? (
                                    t('checker.resultSummary', { visible: resultCount, total: catalog.chartCount })
                                ) : (
                                    <Skeleton className='h-4 w-36' />
                                )}
                            </div>
                        </Typography>
                        {catalog && versionDisplay ? (
                            catalog.sections[view.mode].map(({ rank, standardCount, personalCount }) => (
                                <ChartRankSkeleton
                                    key={rank ?? 'none'}
                                    label={rank ? t('checker.rankSectionLabel', { rank }) : t('checker.noRank')}
                                    standardCount={standardCount}
                                    personalCount={personalCount}
                                    versionDisplay={versionDisplay}
                                />
                            ))
                        ) : (
                            <Skeleton aria-hidden='true' className='min-h-[calc(100dvh-var(--sp-dim-sub-bar-height))] w-full' />
                        )}
                    </LoadingRegion>
                </CheckerListFrame>
            </div>
        </>
    )
}
