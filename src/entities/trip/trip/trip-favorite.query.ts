import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { toast } from 'sonner'
import { toggleFavoriteAction } from '@entities/trip/trip/trip-favorite.action'
import { fetchFavoriteTrips } from '@entities/trip/trip/trip-favorite.api'
import type { TripSummary } from '@entities/trip/trip/trip.type'
import { runServerAction, unwrapActionResult } from '@shared/api/action-result'
import { getErrorMessage, getServerMessage, isApiError } from '@shared/api/api-error'
import { optimisticMutationOptions } from '@shared/query/optimistic-mutation'
import { ERROR_MESSAGE } from '@shared/trip/constants/error-message'
import { isMessageKey, translateMessage } from '@shared/trip/lib/message-key'
import { TRIP_QUERY_KEY } from '@shared/trip/query/query-key'

type FavoriteInput = { tripId: string; isFavorite: boolean }

const FAVORITE_MUTATION_SCOPE = { id: 'trip-favorite' }

const pickErrorMessage = (error: Error, fallback: string) => {
    const serverMessage = isApiError(error) ? getServerMessage(error) : null
    return serverMessage !== null && isMessageKey(serverMessage) ? serverMessage : getErrorMessage(error, ERROR_MESSAGE, fallback)
}

const saveFavorite = async ({ tripId, isFavorite }: FavoriteInput) =>
    unwrapActionResult(await runServerAction(() => toggleFavoriteAction(tripId, isFavorite)))

const markFavorite = (trips: TripSummary[], { tripId, isFavorite }: FavoriteInput) =>
    trips.map((trip) => (trip.id === tripId ? { ...trip, isFavorite } : trip))

const updateFavorites = (favorites: TripSummary[], trips: TripSummary[] | undefined, { tripId, isFavorite }: FavoriteInput) => {
    if (!isFavorite) return favorites.filter((trip) => trip.id !== tripId)
    if (favorites.some((trip) => trip.id === tripId)) return favorites

    const added = trips?.find((trip) => trip.id === tripId)
    return added === undefined ? favorites : [...favorites, { ...added, isFavorite }]
}

export const favoriteTripsQueryOptions = (userId: string) =>
    queryOptions({ queryKey: TRIP_QUERY_KEY.TRIP.FAVORITES(userId), queryFn: fetchFavoriteTrips })

export const useFavoriteTrips = (userId: string) => useQuery(favoriteTripsQueryOptions(userId))

/** Changes the star in the trip list and the favorites of the user at once. Requests go out one by one, so the last press is the one that stays. */
export const useToggleFavorite = (userId: string) => {
    const t = useTranslations()
    const queryClient = useQueryClient()
    const list = optimisticMutationOptions<TripSummary[], FavoriteInput>({
        queryClient,
        queryKey: TRIP_QUERY_KEY.TRIP.LIST,
        mutationFn: saveFavorite,
        update: markFavorite,
    })
    const favorites = optimisticMutationOptions<TripSummary[], FavoriteInput>({
        queryClient,
        queryKey: TRIP_QUERY_KEY.TRIP.FAVORITES(userId),
        mutationFn: saveFavorite,
        update: (previous, input) => updateFavorites(previous, queryClient.getQueryData<TripSummary[]>(TRIP_QUERY_KEY.TRIP.LIST), input),
    })

    return useMutation({
        mutationFn: saveFavorite,
        networkMode: 'always',
        scope: FAVORITE_MUTATION_SCOPE,
        onMutate: async (input, context) => {
            const snapshots = await Promise.all([list.onMutate?.(input, context), favorites.onMutate?.(input, context)])
            return { restore: () => snapshots.forEach((snapshot) => snapshot?.restore()) }
        },
        onError: (error, _input, snapshot) => {
            snapshot?.restore()
            toast.error(translateMessage(t, pickErrorMessage(error, t('trips.card.favoriteFailed'))))
        },
        onSettled: async (_data, error, input, snapshot, context) => {
            await Promise.all([
                list.onSettled?.(undefined, error, input, snapshot, context),
                favorites.onSettled?.(undefined, error, input, snapshot, context),
            ])
        },
    })
}
