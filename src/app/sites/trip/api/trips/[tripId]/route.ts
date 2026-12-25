import { withRouteErrorHandling } from '@entities/trip/auth/route-handler.server'
import { withSession } from '@entities/trip/auth/with-session.server'
import { getTripDetailForUser } from '@entities/trip/trip/trip.access'
import { ApiError } from '@shared/api/api-error'
import { successResponse } from '@shared/server/route-handler'

type Context = { params: Promise<{ tripId: string }> }

export const GET = withRouteErrorHandling(
    withSession(async (_request, { params }: Context, { user }) => {
        const { tripId } = await params
        const { detail } = await getTripDetailForUser(tripId, user.id, 'view')
        if (detail === null) throw new ApiError('NOT_FOUND', 'error.tripNotFound')
        return successResponse(detail)
    }),
)
