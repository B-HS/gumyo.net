import 'server-only'
import { dehydrate, HydrationBoundary } from '@tanstack/react-query'
import { dashboardOverviewQueryOptions } from '@entities/rbms/dashboard/dashboard.query-options'
import {
    playerPlayDaysQueryOptions,
    playerQueryOptions,
    playerRecentQueryOptions,
    playerStatsQueryOptions,
} from '@entities/rbms/player/player.query-options'
import { getQueryClient } from '@shared/query/query-client'
import { fetchRbmsAsViewer, fetchRbmsRecords } from '@shared/rbms/api/rbms-server-request'
import { MemberDashboard } from '@widgets/rbms/home/member-dashboard'
import { MEMBER_RECENT_PARAMS } from '@widgets/rbms/home/member-recent-params.constant'
import { MemberViewerBoundary } from '@widgets/rbms/home/member-viewer-boundary'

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
        <MemberViewerBoundary userId={userId} loginId={loginId}>
            <HydrationBoundary state={dehydrate(queryClient)}>
                <MemberDashboard loginId={loginId} />
            </HydrationBoundary>
        </MemberViewerBoundary>
    )
}
