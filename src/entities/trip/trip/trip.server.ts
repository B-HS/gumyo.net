import 'server-only'
import { unstable_rethrow } from 'next/navigation'
import { cache } from 'react'
import { z } from 'zod'
import { tripDetailSchema, tripLikeSchema, tripMembersSchema, tripSummaryListSchema } from '@entities/trip/trip/trip.schema'
import { tripIdSchema } from '@entities/trip/trip/trip.validate'
import { countSchema, createApiDataSchema } from '@shared/api/api-envelope'
import { toApiError } from '@shared/api/api-error'
import { parseApiResponse } from '@shared/api/parse-api-response'
import { READ_TIMEOUT_MS, readTripAsViewer, readTripAsViewerOrNull, requestTripChange } from '@shared/trip/server/hub'

const TRIPS_PATH = '/trips'

const getTripPath = (tripId: string) => `${TRIPS_PATH}/${encodeURIComponent(tripId)}`

export const readTripSummaries = () => readTripAsViewer(TRIPS_PATH, tripSummaryListSchema)

export const readFavoriteTrips = () => readTripAsViewer(`${TRIPS_PATH}/favorites`, tripSummaryListSchema)

/**
 * Reads a trip with the role of the visitor. Resolves to `null` both for a trip that does not exist and for one that the visitor does not belong to.
 * The metadata and the page of one request share the result.
 */
export const getTripDetail = cache(async (tripId: string) =>
    tripIdSchema.safeParse(tripId).success ? readTripAsViewerOrNull(getTripPath(tripId), tripDetailSchema) : null,
)

/** Only the owner may read the members. */
export const readTripMembers = (tripId: string) => readTripAsViewer(`${getTripPath(tripId)}/members`, tripMembersSchema)

export const readTripLike = (tripId: string) => readTripAsViewer(`${getTripPath(tripId)}/like`, tripLikeSchema)

/**
 * Makes the visitor a member of the trips that they were invited to. The hub takes nothing from an account whose email is not verified.
 * A failure is only logged, because the trips can be read without it and the next visit tries again.
 */
export const acceptInvites = async () => {
    try {
        await parseApiResponse(
            await requestTripChange('/me/invites/accept', { method: 'POST', signal: AbortSignal.timeout(READ_TIMEOUT_MS) }),
            createApiDataSchema(z.object({ accepted: countSchema })),
        )
    } catch (error) {
        unstable_rethrow(error)
        console.error(`[trip] 초대를 받지 못했다: ${toApiError(error).code}`)
    }
}

/** Whether invites wait for the visitor to verify the email. It tells nothing about the trips, because the account may belong to somebody else. */
export const hasWaitingInvite = async () => {
    const { isWaiting } = await readTripAsViewer('/me/invites/waiting', z.object({ isWaiting: z.boolean() }))
    return isWaiting
}
