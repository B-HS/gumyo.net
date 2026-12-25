import { withRouteErrorHandling } from '@entities/trip/auth/route-handler.server'
import { withSession } from '@entities/trip/auth/with-session.server'
import { assertTripAccess } from '@entities/trip/trip/trip.access'
import { findTripUserState } from '@entities/trip/user-state/user-state.repository'
import { successResponse } from '@shared/server/route-handler'

type Context = { params: Promise<{ tripId: string }> }

export const GET = withRouteErrorHandling(
    withSession(async (_request, { params }: Context, { user }) => {
        const { tripId } = await params
        await assertTripAccess(tripId, user.id, 'view')
        return successResponse(await findTripUserState(tripId, user.id))
    }),
)
