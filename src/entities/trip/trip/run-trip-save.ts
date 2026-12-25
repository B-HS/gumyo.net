import 'server-only'
import { eq } from 'drizzle-orm'
import { lockTrip, touchTrip, type TripTransaction } from '@entities/trip/trip/touch-trip'
import { ApiError } from '@shared/api/api-error'
import { getDb } from '@shared/trip/server/db/client'
import { trip } from '@shared/trip/server/db/schema/trip'

/** Saves one part of a trip while the trip is locked, raises its revision and adds the new `updatedAt` to the result. */
export const runTripSave = <Saved extends object>(tripId: string, save: (tx: TripTransaction) => Promise<Saved>) =>
    getDb().transaction(async (tx) => {
        await lockTrip(tx, tripId)
        const saved = await save(tx)
        await touchTrip(tx, tripId)
        const [row] = await tx.select({ updatedAt: trip.updatedAt }).from(trip).where(eq(trip.id, tripId))
        if (row === undefined) throw new ApiError('NOT_FOUND', 'error.tripNotFound')
        return { ...saved, updatedAt: row.updatedAt.toISOString() }
    })
