import 'server-only'
import { eq } from 'drizzle-orm'
import { createAiError } from '@entities/trip/ai/ai.provider'
import type { AiProposalChange, AiProposalDecision } from '@entities/trip/ai/ai.type'
import { aiProposalAnswerSchema, aiProposalChangeListSchema } from '@entities/trip/ai/ai.validate'
import type { TripTransaction } from '@entities/trip/trip/touch-trip'
import { saveDayInTransaction } from '@entities/trip/trip/trip-day.repository'
import { assertTripAccess, getTripDetailForUser } from '@entities/trip/trip/trip.access'
import type { TripDayDetail, TripDetail } from '@entities/trip/trip/trip.type'
import { dayInputSchema, type DayInput } from '@entities/trip/trip/trip.validate'
import { ApiError } from '@shared/api/api-error'
import type { AiJobKind } from '@shared/trip/constants/ai'
import { getDb } from '@shared/trip/server/db/client'
import { tripAiConversation, tripAiJob, tripAiProposal } from '@shared/trip/server/db/schema/ai'
import { trip } from '@shared/trip/server/db/schema/trip'

type ProposalRow = typeof tripAiProposal.$inferSelect
type ScheduleItemInput = NonNullable<DayInput['scheduleItems']>[number]
type NewProposal = { jobId: string; tripId: string; changes: AiProposalChange[]; base: { revision: number; updatedAt: string } }

const createDecidedError = () => new ApiError('VALIDATION_ERROR', 'error.aiProposalAlreadyDecided')
const createStaleError = () => new ApiError('PRECONDITION_FAILED', 'error.aiProposalStale')
const createUnfitError = () => new ApiError('VALIDATION_ERROR', 'error.aiProposalUnreadable')

/** The old server marked a proposal as `applying` for ten minutes. One that it never finished can be applied again. */
export const getProposalStatus = ({ status, leaseExpiresAt }: Pick<ProposalRow, 'status' | 'leaseExpiresAt'>) =>
    status === 'applying' && (leaseExpiresAt === null || leaseExpiresAt.getTime() <= Date.now()) ? 'approved' : status

/**
 * Reads the part of the trip that the provider gets, with the version it was read at. Pass that version as the `base` of the proposal, so that an edit made while the provider was answering makes it stale.
 * Fails when the user has left the trip after asking.
 */
export const readAiTripContext = async (userId: string, tripId: string) => {
    const { detail } = await getTripDetailForUser(tripId, userId, 'view')
    if (detail === null) throw new ApiError('NOT_FOUND', 'error.tripNotFound')
    return {
        base: { revision: detail.revision, updatedAt: detail.updatedAt },
        context: {
            title: detail.title,
            destination: detail.destination,
            dates: [detail.startDate, detail.endDate],
            kinds: detail.scheduleKinds.map(({ id, label }) => ({ id, label })),
            days: detail.days.map((day, dayIndex) => ({
                dayIndex,
                date: day.date,
                title: day.title,
                items: day.scheduleItems.map(({ id, timeLabel, title, note, kindId }) => ({ id, time: timeLabel, title, note, kindId })),
            })),
            bookings: detail.bookings.map(({ title, whenLabel, planStatus }) => ({ title, when: whenLabel, status: planStatus })),
        },
    }
}

const readJson = (text: string): unknown => {
    try {
        return JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1))
    } catch {
        return null
    }
}

/** Reads the changes from the answer to a proposal and `null` from the answer to a question. Call it before the transaction that saves the result, so that an unreadable answer does not undo the recorded usage. */
export const parseAiAnswer = (kind: AiJobKind, text: string) => {
    if (text.trim() === '') throw createAiError('AI_JOB_FAILED')
    if (kind === 'question') return null
    const answer = aiProposalAnswerSchema.safeParse(readJson(text))
    if (!answer.success) throw createAiError('AI_PROPOSAL_UNREADABLE')
    return answer.data.changes
}

export const saveAiProposal = async (tx: TripTransaction, { jobId, tripId, changes, base }: NewProposal) => {
    await tx.insert(tripAiProposal).values({ jobId, tripId, changes, baseTripRevision: base.revision, baseTripUpdatedAt: new Date(base.updatedAt) })
}

const findEditableProposal = async (userId: string, proposalId: string) => {
    const [proposal] = await getDb()
        .select({ tripId: tripAiProposal.tripId, userId: tripAiConversation.userId })
        .from(tripAiProposal)
        .innerJoin(tripAiJob, eq(tripAiProposal.jobId, tripAiJob.id))
        .innerJoin(tripAiConversation, eq(tripAiJob.conversationId, tripAiConversation.id))
        .where(eq(tripAiProposal.id, proposalId))
    if (proposal?.userId !== userId) throw new ApiError('NOT_FOUND', 'error.aiProposalNotFound')
    await assertTripAccess(proposal.tripId, userId, 'edit')
    return proposal
}

const lockProposal = async (tx: TripTransaction, proposalId: string) => {
    const [proposal] = await tx.select().from(tripAiProposal).where(eq(tripAiProposal.id, proposalId)).for('update')
    if (!proposal) throw new ApiError('NOT_FOUND', 'error.aiProposalNotFound')
    return proposal
}

export const decideAiProposal = async (userId: string, proposalId: string, decision: AiProposalDecision) => {
    await findEditableProposal(userId, proposalId)
    const status = decision === 'approve' ? 'approved' : 'rejected'
    await getDb().transaction(async (tx) => {
        const proposal = await lockProposal(tx, proposalId)
        if (proposal.status !== 'pending') throw createDecidedError()
        await tx.update(tripAiProposal).set({ status }).where(eq(tripAiProposal.id, proposalId))
    })
    return { status } as const
}

const applyChange = (items: ScheduleItemInput[], change: AiProposalChange): ScheduleItemInput[] => {
    const { operation, itemId, timeLabel, title, note, kindId } = change
    if (operation === 'add') {
        if (timeLabel === undefined || title === undefined || kindId === undefined) throw createUnfitError()
        return [...items, { timeLabel, title, note, kindId }]
    }
    if (itemId === undefined || !items.some(({ id }) => id === itemId)) throw createUnfitError()
    if (operation === 'delete') return items.filter(({ id }) => id !== itemId)
    return items.map((item) =>
        item.id === itemId
            ? {
                  ...item,
                  timeLabel: timeLabel ?? item.timeLabel,
                  title: title ?? item.title,
                  note: note === undefined ? item.note : note,
                  kindId: kindId ?? item.kindId,
              }
            : item,
    )
}

const createChangedDays = ({ days, scheduleKinds }: TripDetail, changes: AiProposalChange[]) => {
    const kindIds = new Set(scheduleKinds.map(({ id }) => id))
    if (changes.some(({ kindId }) => kindId !== undefined && !kindIds.has(kindId))) throw createUnfitError()

    return [...new Set(changes.map(({ dayIndex }) => dayIndex))].map((dayIndex) => {
        const day: TripDayDetail | undefined = days[dayIndex]
        if (day === undefined) throw createUnfitError()
        const scheduleItems = changes.filter((change) => change.dayIndex === dayIndex).reduce<ScheduleItemInput[]>(applyChange, day.scheduleItems)
        return dayInputSchema.parse({ ...day, scheduleItems })
    })
}

/**
 * Writes an approved proposal into the trip. The days and the new status are saved in one transaction, so a failure leaves the proposal approved.
 * It is refused when the trip has changed since the provider read it. Clear the public copy with `expireTrip(tripId)` afterwards.
 */
export const applyAiProposal = async (userId: string, proposalId: string) => {
    const { tripId } = await findEditableProposal(userId, proposalId)
    const { detail } = await getTripDetailForUser(tripId, userId, 'edit')
    if (detail === null) throw new ApiError('NOT_FOUND', 'error.tripNotFound')

    await getDb().transaction(async (tx) => {
        const proposal = await lockProposal(tx, proposalId)
        const status = getProposalStatus(proposal)
        if (status === 'applied') return
        if (status === 'applying') throw createDecidedError()
        if (status !== 'approved') throw new ApiError('VALIDATION_ERROR', 'error.aiProposalApprovalRequired')

        const [current] = await tx.select({ revision: trip.revision }).from(trip).where(eq(trip.id, tripId)).for('update')
        const baseRevision = proposal.baseTripRevision ?? detail.revision
        if (current?.revision !== baseRevision || detail.revision !== baseRevision) throw createStaleError()

        for (const day of createChangedDays(detail, aiProposalChangeListSchema.parse(proposal.changes))) await saveDayInTransaction(tx, tripId, day)
        await tx.update(tripAiProposal).set({ status: 'applied', leaseId: null, leaseExpiresAt: null }).where(eq(tripAiProposal.id, proposalId))
    })
    return { status: 'applied', tripId } as const
}
