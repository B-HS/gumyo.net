import 'server-only'
import { requireUser } from '@entities/trip/auth/session.server'
import { assertTripAccess } from '@entities/trip/trip/trip.access'
import type { TripAccessLevel } from '@entities/trip/trip/trip.type'
import { tripIdSchema } from '@entities/trip/trip/trip.validate'
import { runAction } from '@shared/api/run-action'

/** Runs a Server Action on one trip after it has checked the session, the id and the role of the user, in this order. The handler still has to check the rest of the input. */
export const runTripAction = async <Data>(tripId: string, level: TripAccessLevel, handler: (id: string, userId: string) => Promise<Data>) => {
    const user = await requireUser()
    return runAction(async () => {
        const id = tripIdSchema.parse(tripId)
        await assertTripAccess(id, user.id, level)
        return handler(id, user.id)
    })
}
