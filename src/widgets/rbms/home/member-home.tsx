import 'server-only'
import { dehydrate, HydrationBoundary } from '@tanstack/react-query'
import { dashboardOverviewQueryOptions } from '@entities/rbms/dashboard/dashboard.query-options'
import {
    playerPlayDaysQueryOptions,
    playerQueryOptions,
    playerRecentQueryOptions,
    playerStatsQueryOptions,
} from '@entities/rbms/player/player.query-options'
import { ViewerGate } from '@features/rbms/viewer-gate/viewer-gate'
import { getQueryClient } from '@shared/query/query-client'
import { fetchRbmsAsViewer, fetchRbmsRecords } from '@shared/rbms/api/rbms-server-request'
import { HomeSkeleton } from '@widgets/rbms/home/home-skeleton'
import { MemberDashboard } from '@widgets/rbms/home/member-dashboard'
import { MEMBER_RECENT_PARAMS } from '@widgets/rbms/home/member-recent-params.constant'

type MemberHomeProps = { userId: string; loginId: string }

/** Reads what the first screen of the dashboard shows. The panels read the rest, and whatever failed here, from the browser. */
export const MemberHome = async ({ userId, loginId }: MemberHomeProps) => {
    const queryClient = getQueryClient()
    await Promise.all([
        queryClient.prefetchQuery(playerQueryOptions(loginId, fetchRbmsRecords)),
        queryClient.prefetchQuery(dashboardOverviewQueryOptions(fetchRbmsAsViewer)),
        queryClient.prefetchQuery(playerStatsQueryOptions(loginId, fetchRbmsRecords)),
        queryClient.prefetchQuery(playerPlayDaysQueryOptions(loginId, fetchRbmsRecords)),
        queryClient.prefetchQuery(playerRecentQueryOptions(loginId, MEMBER_RECENT_PARAMS, fetchRbmsRecords)),
    ])

    return (
        <ViewerGate userId={userId} loginId={loginId} fallback={<HomeSkeleton />}>
            <HydrationBoundary state={dehydrate(queryClient)}>
                <MemberDashboard loginId={loginId} />
            </HydrationBoundary>
        </ViewerGate>
    )
}
