import 'server-only'
import { eq, sql } from 'drizzle-orm'
import { ApiError } from '@shared/api/api-error'
import type { Database } from '@shared/trip/server/db/client'
import { trip } from '@shared/trip/server/db/schema/trip'

export type TripTransaction = Parameters<Parameters<Database['transaction']>[0]>[0]

export const touchTrip = async (tx: TripTransaction, tripId: string) => {
    await tx
        .update(trip)
        .set({ updatedAt: new Date(), revision: sql`${trip.revision} + 1` })
        .where(eq(trip.id, tripId))
}

export const lockTrip = async (tx: TripTransaction, tripId: string) => {
    const [row] = await tx.select({ id: trip.id }).from(trip).where(eq(trip.id, tripId)).limit(1).for('update')
    if (!row) throw new ApiError('NOT_FOUND', 'error.tripNotFound')
}
