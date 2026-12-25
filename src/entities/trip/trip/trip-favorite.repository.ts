import 'server-only'
import { and, asc, desc, eq } from 'drizzle-orm'
import { lockTrip } from '@entities/trip/trip/touch-trip'
import { findTripSummariesForUser } from '@entities/trip/trip/trip.repository'
import { getDb } from '@shared/trip/server/db/client'
import { readForRender } from '@shared/trip/server/db/read-for-render'
import { tripFavorite } from '@shared/trip/server/db/schema/trip'

const FIRST_SORT_ORDER = 0

const findFavoriteTripIds = (userId: string) =>
    readForRender(() =>
        getDb()
            .select({ tripId: tripFavorite.tripId })
            .from(tripFavorite)
            .where(eq(tripFavorite.userId, userId))
            .orderBy(asc(tripFavorite.sortOrder), asc(tripFavorite.createdAt)),
    )

export const findFavoriteTrips = async (userId: string) => {
    const favorites = await findFavoriteTripIds(userId)
    if (favorites.length === 0) return []
    const summaries = await findTripSummariesForUser(userId)
    const byId = new Map(summaries.map((summary) => [summary.id, summary]))
    return favorites.flatMap((favorite) => byId.get(favorite.tripId) ?? [])
}

/** Leaves the revision of the trip alone, because a favorite belongs to the user and must not reject the save of somebody who is editing. */
export const setTripFavorite = async (userId: string, tripId: string, isFavorite: boolean) => {
    await getDb().transaction(async (tx) => {
        await lockTrip(tx, tripId)
        if (!isFavorite) {
            await tx.delete(tripFavorite).where(and(eq(tripFavorite.userId, userId), eq(tripFavorite.tripId, tripId)))
            return
        }
        const [last] = await tx
            .select({ sortOrder: tripFavorite.sortOrder })
            .from(tripFavorite)
            .where(eq(tripFavorite.userId, userId))
            .orderBy(desc(tripFavorite.sortOrder))
            .limit(1)
        const sortOrder = last === undefined ? FIRST_SORT_ORDER : last.sortOrder + 1
        await tx.insert(tripFavorite).values({ userId, tripId, sortOrder }).onDuplicateKeyUpdate({ set: { tripId } })
    })
}
