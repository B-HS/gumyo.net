'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { dashboardOverviewQueryOptions } from '@entities/rbms/dashboard/dashboard.query-options'
import { playerStatsQueryOptions } from '@entities/rbms/player/player.query-options'
import { DashboardPanel } from '@features/rbms/dashboard/dashboard-panel'
import { DASHBOARD_QUERY_OPTIONS } from '@features/rbms/dashboard/dashboard-query-options.constant'
import { DashboardQueryState } from '@features/rbms/dashboard/dashboard-query-state'
import { DashboardSubsection } from '@features/rbms/dashboard/dashboard-subsection'
import { GradeDistributionChart } from '@features/rbms/dashboard/grade-distribution-chart'
import { LampDistribution } from '@features/rbms/lamp/lamp-distribution'
import { EmptyState } from '@shared/ui/empty-state'
import { countDisplayLamps } from '@widgets/rbms/home/count-display-lamps'

type MemberLampPanelProps = { loginId: string }

const NO_PLAY_LAMP = 'NoPlay'

export const MemberLampPanel: FC<MemberLampPanelProps> = ({ loginId }) => {
    const t = useTranslations('pages.dashboard.lamp')
    const stats = useQuery({ ...playerStatsQueryOptions(loginId), ...DASHBOARD_QUERY_OPTIONS })
    const overview = useQuery({ ...dashboardOverviewQueryOptions(), ...DASHBOARD_QUERY_OPTIONS })
    const playedCharts = stats.data?.lamps.reduce((sum, { count }) => sum + count, 0) ?? 0

    return (
        <DashboardPanel title={t('title')}>
            <DashboardQueryState
                query={stats}
                loadingLabel={t('loading')}
                errorMessage={t('loadError')}
                empty={stats.data && playedCharts === 0 ? <EmptyState size='section' title={t('empty')} className='flex-1' /> : null}>
                {({ lamps, cleared, scratch_auto_charts }) => (
                    <>
                        <div className='flex flex-col gap-2 p-3.5'>
                            <LampDistribution
                                lamps={countDisplayLamps(lamps).filter(({ lamp }) => lamp !== NO_PLAY_LAMP)}
                                played={cleared}
                                total={playedCharts}
                                playedLabel={t('clearedLabel')}
                                rateLabel={t('clearRate')}
                            />
                            {scratch_auto_charts > 0 ? (
                                <p className='text-2xs leading-4 text-muted-foreground'>{t('scratchAuto', { count: scratch_auto_charts })}</p>
                            ) : null}
                        </div>
                        <DashboardSubsection title={t('gradeTitle')} className='border-t border-border'>
                            <DashboardQueryState
                                query={overview}
                                loadingLabel={t('gradeLoading')}
                                errorMessage={t('gradeLoadError')}
                                className='gap-2 p-3.5'
                                loadingClassName='min-h-28'>
                                {({ grades }) => <GradeDistributionChart grades={grades} label={t('gradeLabel')} />}
                            </DashboardQueryState>
                            <p className='px-3.5 pb-3.5 text-2xs leading-4 break-keep text-muted-foreground'>{t('gradeNote')}</p>
                        </DashboardSubsection>
                    </>
                )}
            </DashboardQueryState>
        </DashboardPanel>
    )
}
