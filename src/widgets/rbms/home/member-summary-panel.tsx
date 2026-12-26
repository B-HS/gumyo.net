'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { dashboardOverviewQueryOptions } from '@entities/rbms/dashboard/dashboard.query-options'
import { DashboardPanel } from '@features/rbms/dashboard/dashboard-panel'
import { DASHBOARD_QUERY_OPTIONS } from '@features/rbms/dashboard/dashboard-query-options.constant'
import { DashboardQueryState } from '@features/rbms/dashboard/dashboard-query-state'
import { Link } from '@shared/i18n/navigation'
import { DASHBOARD_WIDE_PANEL_CLASS_NAME } from '@shared/rbms/constants/dashboard'
import { formatHoursMinutes, formatPercent } from '@shared/rbms/lib/format'
import { EmptyState } from '@shared/ui/empty-state'
import { FactTiles } from '@shared/ui/fact-tiles'
import { formatCount } from '@shared/ui/format-count'

export const MemberSummaryPanel: FC = () => {
    const t = useTranslations('pages.dashboard.summary')
    const overview = useQuery({ ...dashboardOverviewQueryOptions(), ...DASHBOARD_QUERY_OPTIONS })

    return (
        <DashboardPanel title={t('title')} className={DASHBOARD_WIDE_PANEL_CLASS_NAME} contentClassName='@container'>
            <DashboardQueryState
                query={overview}
                loadingLabel={t('loading')}
                errorMessage={t('loadError')}
                empty={
                    overview.data?.tiles.total_plays === 0 ? (
                        <EmptyState
                            size='section'
                            title={t('empty')}
                            className='flex-1'
                            action={
                                <Button asChild variant='outline' size='sm'>
                                    <Link href='/guide'>{t('guideButton')}</Link>
                                </Button>
                            }
                        />
                    ) : null
                }>
                {({ tiles }) => (
                    <FactTiles
                        label={t('title')}
                        size='value'
                        className='flex-1 grid-cols-2 @md:grid-cols-4'
                        items={[
                            { id: 'totalPlays', label: t('totalPlays'), value: formatCount(tiles.total_plays) },
                            { id: 'playedCharts', label: t('playedCharts'), value: formatCount(tiles.played_charts) },
                            {
                                id: 'clearedCharts',
                                label: t('clearedCharts'),
                                value: formatCount(tiles.cleared_charts),
                                hint: t('clearRate', { rate: formatPercent(tiles.cleared_charts, tiles.played_charts) }),
                            },
                            { id: 'hardOrBetter', label: t('hardOrBetter'), value: formatCount(tiles.hard_or_better) },
                            { id: 'fullComboOrBetter', label: t('fullComboOrBetter'), value: formatCount(tiles.full_combo_or_better) },
                            {
                                id: 'playTime',
                                label: t('playTime'),
                                value: formatHoursMinutes(tiles.play_ms_30d),
                                hint: t('activeDays', { days: tiles.active_days_30d }),
                            },
                            {
                                id: 'streak',
                                label: t('streak'),
                                value: t('days', { days: tiles.streak_days }),
                                hint: t('bestStreak', { days: tiles.best_streak_days }),
                            },
                            { id: 'thisWeek', label: t('thisWeek'), value: formatCount(tiles.this_week_plays) },
                        ]}
                    />
                )}
            </DashboardQueryState>
        </DashboardPanel>
    )
}
