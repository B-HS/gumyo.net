import { withRouteErrorHandling } from '@entities/trip/auth/route-handler.server'
import { withSession } from '@entities/trip/auth/with-session.server'
import { findTripInvites, findTripMembers } from '@entities/trip/trip/trip-member.repository'
import { assertTripAccess } from '@entities/trip/trip/trip.access'
import { successResponse } from '@shared/server/route-handler'

type Context = { params: Promise<{ tripId: string }> }

export const GET = withRouteErrorHandling(
    withSession(async (_request, { params }: Context, { user }) => {
        const { tripId } = await params
        await assertTripAccess(tripId, user.id, 'own')
        const [members, invites] = await Promise.all([findTripMembers(tripId), findTripInvites(tripId)])
        return successResponse({ members, invites })
    }),
)
