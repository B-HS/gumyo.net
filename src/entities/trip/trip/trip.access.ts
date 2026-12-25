import 'server-only'
import { cache } from 'react'
import { findTripDetail } from '@entities/trip/trip/trip.repository'
import { canAccess, resolveTripRole } from '@entities/trip/trip/trip.role'
import type { TripAccessLevel, TripDetail } from '@entities/trip/trip/trip.type'
import { ApiError } from '@shared/api/api-error'
import { getDb } from '@shared/trip/server/db/client'
import { readForRender } from '@shared/trip/server/db/read-for-render'

/** Returns `null` both for a trip that does not exist and for one that the user does not belong to. */
export const getTripRole = (tripId: string, userId: string) =>
    readForRender(async () => {
        const row = await getDb().query.trip.findFirst({
            where: (fields, { eq }) => eq(fields.id, tripId),
            columns: { ownerId: true },
            with: { members: { where: (fields, { eq }) => eq(fields.userId, userId), columns: { role: true } } },
        })
        return row ? resolveTripRole({ ownerId: row.ownerId, memberRole: row.members[0]?.role ?? null }, userId) : null
    })

export const assertTripAccess = async (tripId: string, userId: string, level: TripAccessLevel) => {
    const role = await getTripRole(tripId, userId)
    if (role === null) throw new ApiError('NOT_FOUND', 'error.tripNotFound')
    if (!canAccess(role, level)) throw new ApiError('FORBIDDEN')
    return role
}

/**
 * Reads the trip only after the role allows it. `detail` is `null` when the role is too low, so nothing of the trip can reach the page or its metadata.
 * The metadata and the page of one request share the result.
 */
export const getTripDetailForUser = cache(async (tripId: string, userId: string, level: TripAccessLevel) => {
    const role = await getTripRole(tripId, userId)
    if (role === null || !canAccess(role, level)) return { role, detail: null }
    const trip = await findTripDetail(tripId)
    return { role, detail: trip === null ? null : ({ ...trip, viewerRole: role } satisfies TripDetail) }
})
