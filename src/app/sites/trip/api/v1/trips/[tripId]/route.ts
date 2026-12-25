import { eq } from 'drizzle-orm'
import { toDeveloperTripDetail } from '@entities/trip/developer-api/dto'
import {
    developerApiResponse,
    etagForRevision,
    parseJson,
    requireConfirmation,
    requireIdempotencyKey,
    requireIfMatch,
    withDeveloperApi,
} from '@entities/trip/developer-api/handler'
import { requestFingerprint, runIdempotentMutation } from '@entities/trip/developer-api/idempotency'
import { assertDeveloperApiScope } from '@entities/trip/developer-api/token'
import { expireShare } from '@entities/trip/trip/expire-trip.server'
import type { TripTransaction } from '@entities/trip/trip/touch-trip'
import { replaceTripFromTemplateIfRevisionUnchangedInTransaction } from '@entities/trip/trip/trip-template.repository'
import { assertTripAccess } from '@entities/trip/trip/trip.access'
import { deleteTripIfRevisionUnchangedInTransaction, findTripDetail } from '@entities/trip/trip/trip.repository'
import { canAccess, resolveTripRole } from '@entities/trip/trip/trip.role'
import { purgeTripUploadObjects } from '@entities/trip/upload/upload-purge.repository'
import { ApiError } from '@shared/api/api-error'
import { trip } from '@shared/trip/server/db/schema/trip'
import { tripTemplateSchema } from '@shared/trip/lib/trip-template'

type Context = { params: Promise<{ tripId: string }> }

const findOwnedTrip = async (tx: TripTransaction, tripId: string, userId: string) => {
    const row = await tx.query.trip.findFirst({
        where: (fields, { eq: equals }) => equals(fields.id, tripId),
        columns: { ownerId: true, revision: true, shareSlug: true },
        with: { members: { where: (fields, { eq: equals }) => equals(fields.userId, userId), columns: { role: true } } },
    })
    const role = row ? resolveTripRole({ ownerId: row.ownerId, memberRole: row.members[0]?.role ?? null }, userId) : null
    if (!row || role === null) throw new ApiError('NOT_FOUND', 'error.tripNotFound')
    if (!canAccess(role, 'own')) throw new ApiError('FORBIDDEN')
    return row
}

const parseReplacement = (body: unknown) => {
    if (
        typeof body !== 'object' ||
        body === null ||
        !('destinations' in body) ||
        !Array.isArray(body.destinations) ||
        body.destinations.length === 0
    ) {
        throw new ApiError('VALIDATION_ERROR', 'error.invalidInput')
    }
    return tripTemplateSchema.parse(body)
}

const createCleanup = (shareSlug: string | null, uploadKeys: readonly string[]) => async () => {
    expireShare(shareSlug)
    await purgeTripUploadObjects(uploadKeys)
}

export const GET = (request: Request, { params }: Context) =>
    withDeveloperApi(request, async ({ auth }) => {
        assertDeveloperApiScope(auth, 'trips:read')
        const { tripId } = await params
        await assertTripAccess(tripId, auth.userId, 'own')
        const detail = await findTripDetail(tripId)
        if (detail === null) throw new ApiError('NOT_FOUND', 'error.tripNotFound')
        return developerApiResponse(toDeveloperTripDetail(detail), { headers: { ETag: etagForRevision(detail.revision) } })
    })

export const PUT = (request: Request, { params }: Context) =>
    withDeveloperApi(request, async ({ auth }) => {
        assertDeveloperApiScope(auth, 'trips:write')
        const { tripId } = await params
        const key = requireIdempotencyKey(request)
        const body = await parseJson(request)
        const { response, status, headers } = await runIdempotentMutation(auth.tokenId, key, requestFingerprint(request, body), async (tx) => {
            requireConfirmation(request, 'replace')
            const { revision, shareSlug } = await findOwnedTrip(tx, tripId, auth.userId)
            requireIfMatch(request, revision)
            const { id, removedUploadKeys } = await replaceTripFromTemplateIfRevisionUnchangedInTransaction(
                tx,
                tripId,
                parseReplacement(body),
                revision,
            )
            const [updated] = await tx.select({ revision: trip.revision }).from(trip).where(eq(trip.id, tripId)).limit(1)
            if (!updated) throw new ApiError('INTERNAL_ERROR')
            return {
                response: { id },
                headers: { ETag: etagForRevision(updated.revision) },
                afterCommit: createCleanup(shareSlug, removedUploadKeys),
            }
        })
        return developerApiResponse(response, { status, headers })
    })

export const DELETE = (request: Request, { params }: Context) =>
    withDeveloperApi(request, async ({ auth }) => {
        assertDeveloperApiScope(auth, 'trips:write')
        const { tripId } = await params
        const key = requireIdempotencyKey(request)
        const { response, status, headers } = await runIdempotentMutation(auth.tokenId, key, requestFingerprint(request, null), async (tx) => {
            requireConfirmation(request, 'delete')
            const { revision, shareSlug } = await findOwnedTrip(tx, tripId, auth.userId)
            requireIfMatch(request, revision)
            const removedUploadKeys = await deleteTripIfRevisionUnchangedInTransaction(tx, tripId, revision)
            return { response: { id: tripId, deleted: true }, afterCommit: createCleanup(shareSlug, removedUploadKeys) }
        })
        return developerApiResponse(response, { status, headers })
    })
