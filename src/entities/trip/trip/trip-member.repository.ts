import 'server-only'
import { and, eq, isNull } from 'drizzle-orm'
import { normalizeEmail } from '@entities/trip/auth/accept-invites'
import { touchTrip, type TripTransaction } from '@entities/trip/trip/touch-trip'
import type { AssignableRole, InviteResult, TripInviteView, TripMemberView } from '@entities/trip/trip/trip.type'
import { ApiError } from '@shared/api/api-error'
import type { MemberRole } from '@shared/trip/constants/trip'
import { getDb } from '@shared/trip/server/db/client'
import { readForRender } from '@shared/trip/server/db/read-for-render'
import { user } from '@shared/trip/server/db/schema/auth'
import { trip, tripInvite, tripMember } from '@shared/trip/server/db/schema/trip'

const ROLE_RANK = { owner: 0, editor: 1, viewer: 2 } as const satisfies Record<MemberRole, number>

export const findTripMembers = (tripId: string) =>
    readForRender(async () => {
        const rows = await getDb().query.tripMember.findMany({
            where: (fields, { eq: equals }) => equals(fields.tripId, tripId),
            with: { user: { columns: { name: true, email: true, username: true, image: true } } },
        })
        return rows
            .map((row) => ({ userId: row.userId, ...row.user, role: row.role }) satisfies TripMemberView)
            .toSorted((left, right) => ROLE_RANK[left.role] - ROLE_RANK[right.role] || left.name.localeCompare(right.name))
    })

export const findTripInvites = (tripId: string) =>
    readForRender(async () => {
        const rows = await getDb()
            .select({ id: tripInvite.id, email: tripInvite.email, role: tripInvite.role, createdAt: tripInvite.createdAt })
            .from(tripInvite)
            .where(and(eq(tripInvite.tripId, tripId), isNull(tripInvite.acceptedAt)))
        return rows.map((row) => ({ ...row, createdAt: row.createdAt.toISOString() }) satisfies TripInviteView)
    })

const changeMembers = <Result>(tripId: string, change: (tx: TripTransaction, ownerId: string) => Promise<Result>) =>
    getDb().transaction(async (tx) => {
        const [current] = await tx.select({ ownerId: trip.ownerId }).from(trip).where(eq(trip.id, tripId)).for('update')
        if (!current) throw new ApiError('NOT_FOUND', 'error.tripNotFound')
        const result = await change(tx, current.ownerId)
        await touchTrip(tx, tripId)
        return result
    })

/**
 * Adds the account of the email as a member, or leaves an invite when nobody has signed up with it.
 * An account whose email is not verified gets an invite too, because it may belong to somebody else.
 * The invite is accepted once the email is verified.
 */
export const inviteMember = (tripId: string, email: string, role: AssignableRole, invitedBy: string) =>
    changeMembers(tripId, async (tx, ownerId): Promise<InviteResult> => {
        const normalized = normalizeEmail(email)
        const [account] = await tx.select({ id: user.id, emailVerified: user.emailVerified }).from(user).where(eq(user.email, normalized))
        if (account?.id === ownerId) throw new ApiError('VALIDATION_ERROR', 'error.ownerAlreadyMember')

        const inviteOfEmail = and(eq(tripInvite.tripId, tripId), eq(tripInvite.email, normalized))
        if (account?.emailVerified) {
            await tx.insert(tripMember).values({ tripId, userId: account.id, role }).onDuplicateKeyUpdate({ set: { role } })
            await tx.delete(tripInvite).where(inviteOfEmail)
            return { kind: 'member', userId: account.id }
        }

        await tx
            .insert(tripInvite)
            .values({ tripId, email: normalized, role, invitedBy })
            .onDuplicateKeyUpdate({ set: { role, invitedBy, acceptedAt: null } })
        const [invite] = await tx.select({ id: tripInvite.id }).from(tripInvite).where(inviteOfEmail)
        if (!invite) throw new ApiError('INTERNAL_ERROR')
        return { kind: 'invite', inviteId: invite.id }
    })

export const updateMemberRole = (tripId: string, userId: string, role: AssignableRole) =>
    changeMembers(tripId, async (tx, ownerId) => {
        if (ownerId === userId) throw new ApiError('VALIDATION_ERROR', 'error.ownerRoleImmutable')
        await tx
            .update(tripMember)
            .set({ role })
            .where(and(eq(tripMember.tripId, tripId), eq(tripMember.userId, userId)))
    })

export const removeMember = (tripId: string, userId: string) =>
    changeMembers(tripId, async (tx, ownerId) => {
        if (ownerId === userId) throw new ApiError('VALIDATION_ERROR', 'error.ownerCannotRemove')
        await tx.delete(tripMember).where(and(eq(tripMember.tripId, tripId), eq(tripMember.userId, userId)))
    })

export const removeInvite = (tripId: string, inviteId: string) =>
    changeMembers(tripId, async (tx) => {
        await tx.delete(tripInvite).where(and(eq(tripInvite.tripId, tripId), eq(tripInvite.id, inviteId)))
    })
