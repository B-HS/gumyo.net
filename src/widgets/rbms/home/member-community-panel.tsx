'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { recentActivityQueryOptions } from '@entities/rbms/activity/activity.query-options'
import { statsSummaryQueryOptions } from '@entities/rbms/stats/stats.query-options'
import { DashboardPanel } from '@features/rbms/dashboard/dashboard-panel'
import { DASHBOARD_QUERY_OPTIONS } from '@features/rbms/dashboard/dashboard-query-options.constant'
import { DashboardQueryState } from '@features/rbms/dashboard/dashboard-query-state'
import { SectionFootnote } from '@features/rbms/section-footnote/section-footnote'
import { DASHBOARD_COMMUNITY_ACTIVITY_LIMIT, DASHBOARD_FULL_PANEL_CLASS_NAME } from '@shared/rbms/constants/dashboard'
import { EmptyState } from '@shared/ui/empty-state'
import { formatCount } from '@shared/ui/format-count'
import { ActivityList } from '@widgets/rbms/home/activity-list'

export const MemberCommunityPanel: FC = () => {
    const t = useTranslations('pages.dashboard.community')
    const { data: stats } = useQuery({ ...statsSummaryQueryOptions(), ...DASHBOARD_QUERY_OPTIONS })
    const activity = useQuery({ ...recentActivityQueryOptions(DASHBOARD_COMMUNITY_ACTIVITY_LIMIT), ...DASHBOARD_QUERY_OPTIONS })

    return (
        <DashboardPanel
            title={t('title')}
            className={DASHBOARD_FULL_PANEL_CLASS_NAME}
            isDescriptionKept
            description={
                stats
                    ? t('serverLine', {
                          charts: formatCount(stats.charts),
                          players: formatCount(stats.players),
                          scores: formatCount(stats.scores),
                      })
                    : null
            }
            foot={<SectionFootnote>{t('note')}</SectionFootnote>}>
            <DashboardQueryState
                query={activity}
                loadingLabel={t('loading')}
                errorMessage={t('loadError')}
                loadingClassName='min-h-40'
                empty={activity.data?.length === 0 ? <EmptyState size='section' title={t('empty')} /> : null}>
                {(rows) => <ActivityList label={t('listLabel')} rows={rows} />}
            </DashboardQueryState>
        </DashboardPanel>
    )
}
