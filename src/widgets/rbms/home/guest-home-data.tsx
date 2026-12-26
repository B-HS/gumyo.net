import 'server-only'
import { dehydrate, HydrationBoundary } from '@tanstack/react-query'
import { recentActivityQueryOptions } from '@entities/rbms/activity/activity.query-options'
import { statsSummaryQueryOptions } from '@entities/rbms/stats/stats.query-options'
import { getQueryClient } from '@shared/query/query-client'
import { fetchRbmsRecords } from '@shared/rbms/api/rbms-server-request'
import { DASHBOARD_RECENT_PLAYS_LIMIT } from '@shared/rbms/constants/dashboard'
import { GuestRecentPanel } from '@widgets/rbms/home/guest-recent-panel'
import { GuestStatsPanel } from '@widgets/rbms/home/guest-stats-panel'

export const GuestHomeData = async () => {
    const queryClient = getQueryClient()
    await Promise.all([
        queryClient.prefetchQuery(statsSummaryQueryOptions(fetchRbmsRecords)),
        queryClient.prefetchQuery(recentActivityQueryOptions(DASHBOARD_RECENT_PLAYS_LIMIT, fetchRbmsRecords)),
    ])

    return (
        <HydrationBoundary state={dehydrate(queryClient)}>
            <GuestStatsPanel />
            <GuestRecentPanel />
        </HydrationBoundary>
    )
}
