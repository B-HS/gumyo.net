'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { statsSummaryQueryOptions } from '@entities/rbms/stats/stats.query-options'
import { DashboardPanel } from '@features/rbms/dashboard/dashboard-panel'
import { DASHBOARD_QUERY_OPTIONS } from '@features/rbms/dashboard/dashboard-query-options.constant'
import { DashboardQueryState } from '@features/rbms/dashboard/dashboard-query-state'
import { DASHBOARD_FILL_PANEL_CLASS_NAME } from '@shared/rbms/constants/dashboard'
import { FactList } from '@shared/ui/fact-list'
import { FactTiles } from '@shared/ui/fact-tiles'
import { formatCount } from '@shared/ui/format-count'

export const GuestStatsPanel: FC = () => {
    const t = useTranslations('browse.home.stats')
    const stats = useQuery({ ...statsSummaryQueryOptions(), ...DASHBOARD_QUERY_OPTIONS })

    return (
        <DashboardPanel title={t('title')} className={DASHBOARD_FILL_PANEL_CLASS_NAME}>
            <DashboardQueryState query={stats} loadingLabel={t('loading')} errorMessage={t('loadError')}>
                {({ charts, players, scores }) => (
                    <>
                        <FactTiles
                            size='key'
                            className='border-b'
                            items={[{ id: 'charts', label: t('charts'), value: formatCount(charts), isMuted: charts === 0 }]}
                        />
                        <FactList
                            items={[
                                { id: 'players', label: t('players'), value: formatCount(players) },
                                { id: 'submissions', label: t('submissions'), value: formatCount(scores) },
                            ]}
                        />
                    </>
                )}
            </DashboardQueryState>
        </DashboardPanel>
    )
}
