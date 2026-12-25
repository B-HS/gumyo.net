import 'server-only'
import { dehydrate, HydrationBoundary } from '@tanstack/react-query'
import { cookies } from 'next/headers'
import { favoriteTripsQueryOptions } from '@entities/trip/trip/trip-favorite.query'
import { findFavoriteTrips } from '@entities/trip/trip/trip-favorite.repository'
import { isSidebarCollapsed } from '@shared/lib/sidebar-state-cookie'
import { getQueryClient } from '@shared/query/query-client'
import { SIDEBAR_COOKIE_NAME } from '@shared/trip/constants/site'
import { TripAppShell, type TripAppShellProps } from '@widgets/trip/app-shell/trip-app-shell'

/**
 * Reads the sidebar cookie and the favorites, so the first screen already has both.
 */
export const TripAppFrame = async (props: Omit<TripAppShellProps, 'defaultCollapsed'>) => {
    const { id: userId } = props.user
    const queryClient = getQueryClient()
    const [cookieStore] = await Promise.all([
        cookies(),
        queryClient.prefetchQuery({ ...favoriteTripsQueryOptions(userId), queryFn: () => findFavoriteTrips(userId) }),
    ])

    return (
        <HydrationBoundary state={dehydrate(queryClient)}>
            <TripAppShell {...props} defaultCollapsed={isSidebarCollapsed(cookieStore.get(SIDEBAR_COOKIE_NAME)?.value)} />
        </HydrationBoundary>
    )
}
