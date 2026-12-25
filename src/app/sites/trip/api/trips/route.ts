import { withRouteErrorHandling } from '@entities/trip/auth/route-handler.server'
import { withSession } from '@entities/trip/auth/with-session.server'
import { findTripSummariesForUser } from '@entities/trip/trip/trip.repository'
import { successResponse } from '@shared/server/route-handler'

export const GET = withRouteErrorHandling(
    withSession(async (_request, _context, { user }) => successResponse(await findTripSummariesForUser(user.id))),
)
