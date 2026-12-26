'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { type FC, useState } from 'react'
import { dashboardTableProgressQueryOptions } from '@entities/rbms/dashboard/dashboard.query-options'
import { DashboardPanel } from '@features/rbms/dashboard/dashboard-panel'
import { DASHBOARD_QUERY_OPTIONS } from '@features/rbms/dashboard/dashboard-query-options.constant'
import { DashboardQueryState } from '@features/rbms/dashboard/dashboard-query-state'
import { TableLevelProgressList } from '@features/rbms/dashboard/table-level-progress-list'
import { LampDistribution } from '@features/rbms/lamp/lamp-distribution'
import { DASHBOARD_PROGRESS_TABLES, DASHBOARD_WIDE_PANEL_CLASS_NAME } from '@shared/rbms/constants/dashboard'
import { EmptyState } from '@shared/ui/empty-state'
import { PercentText } from '@shared/ui/percent-text'
import { RatioText } from '@shared/ui/ratio-text'
import { SegmentedControl } from '@shared/ui/segmented-control'
import { countDisplayLamps } from '@widgets/rbms/home/count-display-lamps'

type ProgressTableId = (typeof DASHBOARD_PROGRESS_TABLES)[number]['id']

export const MemberTableProgressPanel: FC = () => {
    const [tableId, setTableId] = useState<ProgressTableId>(DASHBOARD_PROGRESS_TABLES[0].id)
    const t = useTranslations('pages.dashboard.tableProgress')
    const progress = useQuery({ ...dashboardTableProgressQueryOptions(tableId), ...DASHBOARD_QUERY_OPTIONS })

    return (
        <DashboardPanel
            title={t('title')}
            className={DASHBOARD_WIDE_PANEL_CLASS_NAME}
            contentClassName='@container'
            description={
                progress.data ? (
                    <>
                        <RatioText value={progress.data.played} total={progress.data.total} />
                        {' · '}
                        <PercentText value={progress.data.played} total={progress.data.total} />
                    </>
                ) : null
            }
            end={
                <SegmentedControl
                    variant='flush'
                    aria-label={t('tableLabel')}
                    options={DASHBOARD_PROGRESS_TABLES.map(({ id, labelKey }) => ({ value: id, label: t(`tables.${labelKey}`) }))}
                    value={tableId}
                    onChange={setTableId}
                />
            }>
            <DashboardQueryState
                query={progress}
                loadingLabel={t('loading')}
                errorMessage={t('loadError')}
                className='gap-3.5 p-3.5 @xl:flex-row @xl:gap-6'
                loadingClassName='min-h-64'
                empty={progress.data?.total === 0 ? <EmptyState size='section' title={t('empty')} className='flex-1' /> : null}>
                {({ lamps, played, total, levels, symbol }) => (
                    <>
                        <div className='min-w-0 @xl:w-72 @xl:shrink-0'>
                            <LampDistribution lamps={countDisplayLamps(lamps)} played={played} total={total} playedLabel={t('playedLabel')} />
                        </div>
                        <div className='min-w-0 flex-1'>
                            <TableLevelProgressList
                                label={t('levelsLabel')}
                                columns={{ level: t('columnLevel'), lamps: t('columnLamps'), played: t('columnPlayed'), cleared: t('columnCleared') }}
                                symbol={symbol}
                                levels={levels}
                            />
                        </div>
                    </>
                )}
            </DashboardQueryState>
        </DashboardPanel>
    )
}
