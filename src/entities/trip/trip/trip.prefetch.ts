import 'server-only'
import type { QueryClient } from '@tanstack/react-query'
import { getTripDetail, readTripLike, readTripMembers, readTripSummaries } from '@entities/trip/trip/trip.server'
import { ApiError } from '@shared/api/api-error'
import { TRIP_QUERY_KEY } from '@shared/trip/query/query-key'

export const prefetchTripList = async (queryClient: QueryClient) =>
    queryClient.prefetchQuery({ queryKey: TRIP_QUERY_KEY.TRIP.LIST, queryFn: readTripSummaries })

export const prefetchTripDetail = async (queryClient: QueryClient, tripId: string) =>
    queryClient.prefetchQuery({
        queryKey: TRIP_QUERY_KEY.TRIP.DETAIL(tripId),
        queryFn: async () => {
            const detail = await getTripDetail(tripId)
            if (detail === null) throw new ApiError('NOT_FOUND', 'error.tripNotFound')
            return detail
        },
    })

/** The hub answers only the owner, so do not ask for anybody else. */
export const prefetchTripMembers = async (queryClient: QueryClient, tripId: string) =>
    queryClient.prefetchQuery({ queryKey: TRIP_QUERY_KEY.TRIP.MEMBERS(tripId), queryFn: () => readTripMembers(tripId) })

export const prefetchTripLike = async (queryClient: QueryClient, tripId: string) =>
    queryClient.prefetchQuery({ queryKey: TRIP_QUERY_KEY.TRIP.LIKE(tripId), queryFn: () => readTripLike(tripId) })
