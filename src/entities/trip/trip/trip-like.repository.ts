import 'server-only'
import { and, count, eq, sql } from 'drizzle-orm'
import { lockTrip } from '@entities/trip/trip/touch-trip'
import type { TripLikeState } from '@entities/trip/trip/trip.type'
import { ApiError } from '@shared/api/api-error'
import type { MessageKey } from '@shared/trip/lib/message-key'
import { getDb } from '@shared/trip/server/db/client'
import { readForRender } from '@shared/trip/server/db/read-for-render'
import { trip, tripLike } from '@shared/trip/server/db/schema/trip'

const TRIP_NOT_FOUND = 'error.tripNotFound' satisfies MessageKey

export const findTripIsPublic = async (tripId: string) => {
    const [row] = await getDb().select({ isPublic: trip.isPublic }).from(trip).where(eq(trip.id, tripId)).limit(1)
    return row?.isPublic ?? null
}

export const findTripLikeState = (tripId: string, userId: string | null): Promise<TripLikeState> =>
    readForRender(async () => {
        const [row] = await getDb().select({ likeCount: trip.likeCount }).from(trip).where(eq(trip.id, tripId)).limit(1)
        if (!row) throw new ApiError('NOT_FOUND', TRIP_NOT_FOUND)
        if (userId === null) return { count: row.likeCount, liked: false }
        const [like] = await getDb()
            .select({ userId: tripLike.userId })
            .from(tripLike)
            .where(and(eq(tripLike.tripId, tripId), eq(tripLike.userId, userId)))
            .limit(1)
        return { count: row.likeCount, liked: like !== undefined }
    })

/**
 * Leaves the revision and the edit time of the trip alone, because a like must not reject the save of somebody who is editing.
 * `updatedAt` is written back as it is. Without it the `$onUpdate` of the column sets the current time.
 */
export const setTripLike = async (tripId: string, userId: string, liked: boolean): Promise<TripLikeState> => {
    const likeCount = await getDb().transaction(async (tx) => {
        await lockTrip(tx, tripId)
        if (liked) await tx.insert(tripLike).values({ tripId, userId }).onDuplicateKeyUpdate({ set: { tripId } })
        else await tx.delete(tripLike).where(and(eq(tripLike.tripId, tripId), eq(tripLike.userId, userId)))
        const [row] = await tx.select({ value: count() }).from(tripLike).where(eq(tripLike.tripId, tripId))
        const value = row?.value ?? 0
        await tx
            .update(trip)
            .set({ likeCount: value, updatedAt: sql`${trip.updatedAt}` })
            .where(eq(trip.id, tripId))
        return value
    })
    return { count: likeCount, liked }
}
