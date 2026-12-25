import { withRouteErrorHandling } from '@entities/trip/auth/route-handler.server'
import { getServerSession } from '@entities/trip/auth/session.server'
import { findTripIsPublic, findTripLikeState } from '@entities/trip/trip/trip-like.repository'
import { assertTripAccess } from '@entities/trip/trip/trip.access'
import { ApiError } from '@shared/api/api-error'
import { successResponse } from '@shared/server/route-handler'

type Context = { params: Promise<{ tripId: string }> }

export const GET = withRouteErrorHandling(async (_request, { params }: Context) => {
    const [{ tripId }, session] = await Promise.all([params, getServerSession()])
    if ((await findTripIsPublic(tripId)) !== true) {
        if (session === null) throw new ApiError('NOT_FOUND', 'error.tripNotFound')
        await assertTripAccess(tripId, session.user.id, 'view')
    }
    return successResponse(await findTripLikeState(tripId, session?.user.id ?? null))
})
