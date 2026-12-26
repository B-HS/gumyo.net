'use server'

import { createTripPath, runTripAction } from '@entities/trip/trip/run-trip-action'
import { savedFavoriteSchema } from '@entities/trip/trip/trip.schema'
import { favoriteFlagSchema } from '@entities/trip/trip/trip.validate'

export const toggleFavoriteAction = async (tripId: string, isFavorite: boolean) =>
    runTripAction({
        createRequest: () => ({
            method: 'PUT',
            path: createTripPath(tripId, 'favorite'),
            body: { isFavorite: favoriteFlagSchema.parse(isFavorite) },
        }),
        schema: savedFavoriteSchema,
    })
