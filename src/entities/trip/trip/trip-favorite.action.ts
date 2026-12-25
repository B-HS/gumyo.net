'use server'

import { requireUser } from '@entities/trip/auth/session.server'
import { setTripFavorite } from '@entities/trip/trip/trip-favorite.repository'
import { assertTripAccess } from '@entities/trip/trip/trip.access'
import { favoriteFlagSchema, tripIdSchema } from '@entities/trip/trip/trip.validate'
import { runAction } from '@shared/api/run-action'

export const toggleFavoriteAction = async (tripId: string, isFavorite: boolean) => {
    const user = await requireUser()
    return runAction(async () => {
        const id = tripIdSchema.parse(tripId)
        const flag = favoriteFlagSchema.parse(isFavorite)
        await assertTripAccess(id, user.id, 'view')
        await setTripFavorite(user.id, id, flag)
        return { id, isFavorite: flag }
    })
}
