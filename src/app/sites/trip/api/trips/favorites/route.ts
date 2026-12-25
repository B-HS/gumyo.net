import { withRouteErrorHandling } from '@entities/trip/auth/route-handler.server'
import { withSession } from '@entities/trip/auth/with-session.server'
import { findFavoriteTrips } from '@entities/trip/trip/trip-favorite.repository'
import { successResponse } from '@shared/server/route-handler'

export const GET = withRouteErrorHandling(withSession(async (_request, _context, { user }) => successResponse(await findFavoriteTrips(user.id))))
