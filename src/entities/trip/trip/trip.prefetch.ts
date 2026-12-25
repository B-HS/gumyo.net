import 'server-only'
import type { QueryClient } from '@tanstack/react-query'
import { findTripLikeState } from '@entities/trip/trip/trip-like.repository'
import { findTripInvites, findTripMembers } from '@entities/trip/trip/trip-member.repository'
import { getTripDetailForUser } from '@entities/trip/trip/trip.access'
import { findTripSummariesForUser } from '@entities/trip/trip/trip.repository'
import { ApiError } from '@shared/api/api-error'
import { TRIP_QUERY_KEY } from '@shared/trip/query/query-key'

export const prefetchTripList = async (queryClient: QueryClient, userId: string) =>
    queryClient.prefetchQuery({ queryKey: TRIP_QUERY_KEY.TRIP.LIST, queryFn: () => findTripSummariesForUser(userId) })

/** Reads the role before the trip, so nothing of the trip reaches the page of somebody who does not belong to it. */
export const prefetchTripDetail = async (queryClient: QueryClient, tripId: string, userId: string) =>
    queryClient.prefetchQuery({
        queryKey: TRIP_QUERY_KEY.TRIP.DETAIL(tripId),
        queryFn: async () => {
            const { detail } = await getTripDetailForUser(tripId, userId, 'view')
            if (detail === null) throw new ApiError('NOT_FOUND', 'error.tripNotFound')
            return detail
        },
    })

/** Does not check the role, so the page has to turn away everyone but the owner first. */
export const prefetchTripMembers = async (queryClient: QueryClient, tripId: string) =>
    queryClient.prefetchQuery({
        queryKey: TRIP_QUERY_KEY.TRIP.MEMBERS(tripId),
        queryFn: async () => {
            const [members, invites] = await Promise.all([findTripMembers(tripId), findTripInvites(tripId)])
            return { members, invites }
        },
    })

/** Does not check that the user may see the trip, so the page has to do that first. */
export const prefetchTripLike = async (queryClient: QueryClient, tripId: string, userId: string | null) =>
    queryClient.prefetchQuery({ queryKey: TRIP_QUERY_KEY.TRIP.LIKE(tripId), queryFn: () => findTripLikeState(tripId, userId) })
