import 'server-only'
import { and, eq, isNull } from 'drizzle-orm'
import { touchTrip } from '@entities/trip/trip/touch-trip'
import { getDb } from '@shared/trip/server/db/client'
import { user } from '@shared/trip/server/db/schema/auth'
import { trip, tripInvite, tripMember } from '@shared/trip/server/db/schema/trip'

type PendingInvite = { id: string; tripId: string }

export const normalizeEmail = (email: string) => email.trim().toLowerCase()

const isPendingFor = (email: string) => and(eq(tripInvite.email, normalizeEmail(email)), isNull(tripInvite.acceptedAt))

const acceptInvite = ({ id, tripId }: PendingInvite, userId: string) =>
    getDb().transaction(async (tx) => {
        await tx.select({ id: trip.id }).from(trip).where(eq(trip.id, tripId)).for('update')
        const [invite] = await tx
            .select({ role: tripInvite.role })
            .from(tripInvite)
            .where(and(eq(tripInvite.id, id), isNull(tripInvite.acceptedAt)))
            .for('update')
        if (!invite) return 0

        await tx
            .insert(tripMember)
            .values({ tripId, userId, role: invite.role })
            .onDuplicateKeyUpdate({ set: { role: invite.role } })
        await tx.update(tripInvite).set({ acceptedAt: new Date() }).where(eq(tripInvite.id, id))
        await touchTrip(tx, tripId)
        return 1
    })

/**
 * Turns the invites sent to the email of the user into memberships.
 * An account whose email is not verified gets nothing, because it may belong to somebody else. That also holds on a server that cannot send verification mails.
 */
export const acceptPendingInvitesForUser = async (userId: string) => {
    const db = getDb()
    const [account] = await db.select({ email: user.email, emailVerified: user.emailVerified }).from(user).where(eq(user.id, userId)).limit(1)
    if (!account?.emailVerified) return { accepted: 0 }

    const invites = await db.select({ id: tripInvite.id, tripId: tripInvite.tripId }).from(tripInvite).where(isPendingFor(account.email))

    let accepted = 0
    for (const invite of invites) accepted += await acceptInvite(invite, userId)
    return { accepted }
}

/** Whether invites wait for the user to verify the email. It tells nothing about the trips, because the account may belong to somebody else. */
export const hasWaitingInvite = async ({ email, emailVerified }: { email: string; emailVerified: boolean }) => {
    if (emailVerified) return false

    const invites = await getDb().select({ id: tripInvite.id }).from(tripInvite).where(isPendingFor(email)).limit(1)
    return invites.length > 0
}
