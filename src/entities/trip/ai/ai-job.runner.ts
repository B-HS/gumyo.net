import 'server-only'
import { and, asc, eq, gte, inArray, lt, lte, or } from 'drizzle-orm'
import { addAiUsage, findAiJobInput, saveAiAnswer } from '@entities/trip/ai/ai-conversation.repository'
import { getAiKeySecret } from '@entities/trip/ai/ai-key.repository'
import { parseAiAnswer, readAiTripContext, saveAiProposal } from '@entities/trip/ai/ai-proposal.repository'
import { createAiError, generateProviderText, type ProviderAnswer } from '@entities/trip/ai/ai.provider'
import type { AiJobErrorCode } from '@entities/trip/ai/ai.type'
import { aiJobErrorCodeSchema } from '@entities/trip/ai/ai.validate'
import type { TripTransaction } from '@entities/trip/trip/touch-trip'
import { assertTripAccess } from '@entities/trip/trip/trip.access'
import { ApiError, isApiError, toLoggableError } from '@shared/api/api-error'
import type { AiJobKind } from '@shared/trip/constants/ai'
import { getDb } from '@shared/trip/server/db/client'
import { tripAiConversation, tripAiDispatch, tripAiJob } from '@shared/trip/server/db/schema/ai'

const LEASE_MS = 10 * 60 * 1000
const RETRY_DELAY_MS = 60 * 1000
const MAX_ATTEMPTS = 4
const MAX_RUNNING_JOBS = 2
const PENDING_BATCH_SIZE = 20

/** A repeated run costs the user money, so failures that end the same way every time stop at once. An unusable answer gets one more chance. */
const MAX_ATTEMPTS_BY_CODE = new Map<string, number>([
    ['AI_KEY_REQUIRED', 1],
    ['AI_KEY_REJECTED', 1],
    ['AI_MODEL_NOT_FOUND', 1],
    ['AI_NOT_CONFIGURED', 1],
    ['FORBIDDEN', 1],
    ['NOT_FOUND', 1],
    ['AI_PROPOSAL_UNREADABLE', 2],
    ['AI_JOB_FAILED', 2],
])

const INSTRUCTION: Record<AiJobKind, string> = {
    question: 'You answer questions about the provided trip context. Do not claim facts that are not in the context. Keep the answer concise.',
    proposal: [
        'You are a travel itinerary editor.',
        'Return JSON only: {"changes":[{"operation":"add|update|delete","dayIndex":0,"itemId":"optional","timeLabel":"optional","title":"optional","note":"optional","kindId":"optional"}]}.',
        'Use the dayIndex, item ids and kind ids of the trip context and never invent them.',
        'An add needs timeLabel, title and kindId. An update or a delete needs itemId.',
        'Propose only changes requested by the user.',
    ].join(' '),
}

type JobInput = NonNullable<Awaited<ReturnType<typeof findAiJobInput>>>
type TripContext = Awaited<ReturnType<typeof readAiTripContext>>
type DispatchRow = typeof tripAiDispatch.$inferSelect
type Claim = { jobId: string; leaseId: string; attempts: number }
type PaidRun = { input: JobInput; answer: ProviderAnswer }
type JobResult = 'done' | 'busy' | 'failed'
type RunnerState = { runningCount: number; isStopping: boolean }

const globalStore: typeof globalThis & { tripAiRunner?: RunnerState } = globalThis

const createRunnerState = () => {
    const state: RunnerState = { runningCount: 0, isStopping: false }
    process.once('SIGTERM', () => {
        state.isStopping = true
    })
    return state
}

const getRunnerState = () => (globalStore.tripAiRunner ??= createRunnerState())

const isDue = ({ status, nextAttemptAt, leaseExpiresAt }: DispatchRow, now: Date) => {
    if (status === 'queued') return true
    if (status === 'failed') return nextAttemptAt !== null && nextAttemptAt <= now
    return status === 'sending' && leaseExpiresAt !== null && leaseExpiresAt <= now
}

/** Finds the rows that `isDue` accepts. A failed row without a next time has ended for good. */
const createDueFilter = (now: Date) =>
    or(
        eq(tripAiDispatch.status, 'queued'),
        and(eq(tripAiDispatch.status, 'failed'), lte(tripAiDispatch.nextAttemptAt, now)),
        and(eq(tripAiDispatch.status, 'sending'), lte(tripAiDispatch.leaseExpiresAt, now)),
    )

const lockDispatch = async (tx: TripTransaction, jobId: string) => {
    const [row] = await tx.select().from(tripAiDispatch).where(eq(tripAiDispatch.jobId, jobId)).for('update')
    return row
}

const closeDispatch = async (tx: TripTransaction, jobId: string) => {
    await tx
        .update(tripAiDispatch)
        .set({ status: 'sent', leaseId: null, leaseExpiresAt: null, nextAttemptAt: null, lastError: null })
        .where(eq(tripAiDispatch.jobId, jobId))
}

const claimJob = (jobId: string): Promise<Claim | 'done' | 'busy'> =>
    getDb().transaction(async (tx) => {
        const dispatch = await lockDispatch(tx, jobId)
        const [job] = await tx
            .select({ status: tripAiJob.status, leaseExpiresAt: tripAiJob.leaseExpiresAt })
            .from(tripAiJob)
            .where(eq(tripAiJob.id, jobId))
            .for('update')
        if (dispatch === undefined || job === undefined) return 'busy'
        if (job.status === 'done') {
            await closeDispatch(tx, jobId)
            return 'done'
        }

        const now = new Date()
        const isRunningElsewhere = job.status === 'running' && job.leaseExpiresAt !== null && job.leaseExpiresAt > now
        if (isRunningElsewhere || !isDue(dispatch, now) || dispatch.attempts >= MAX_ATTEMPTS) return 'busy'

        const attempts = dispatch.attempts + 1
        const lease = { leaseId: crypto.randomUUID(), leaseExpiresAt: new Date(now.getTime() + LEASE_MS) }
        await tx
            .update(tripAiDispatch)
            .set({ ...lease, status: 'sending', attempts, lastAttemptAt: now, nextAttemptAt: null })
            .where(eq(tripAiDispatch.jobId, jobId))
        await tx
            .update(tripAiJob)
            .set({ ...lease, status: 'running', attempts, error: null })
            .where(eq(tripAiJob.id, jobId))
        return { jobId, leaseId: lease.leaseId, attempts }
    })

const lockLease = async (tx: TripTransaction, { jobId, leaseId }: Claim) => {
    const dispatch = await lockDispatch(tx, jobId)
    return dispatch?.status === 'sending' && dispatch.leaseId === leaseId && dispatch.leaseExpiresAt !== null && dispatch.leaseExpiresAt > new Date()
}

const createPrompt = ({ kind, history, question }: JobInput, context: TripContext['context']) =>
    [
        INSTRUCTION[kind],
        'Trip context:',
        JSON.stringify(context),
        'Conversation:',
        ...history.map(({ role, content }) => `${role}: ${content}`),
        `User request: ${question}`,
    ].join('\n')

const toUsageSource = (jobId: string, { conversationId, userId, provider, model }: JobInput) => ({ jobId, conversationId, userId, provider, model })

const saveResult = (claim: Claim, { input, answer }: PaidRun, base: TripContext['base']) => {
    const { jobId } = claim
    const changes = parseAiAnswer(input.kind, answer.text)
    return getDb().transaction(async (tx): Promise<JobResult> => {
        if (!(await lockLease(tx, claim))) return 'busy'
        const source = toUsageSource(jobId, input)
        await saveAiAnswer(tx, source, answer)
        await addAiUsage(tx, source, answer)
        if (changes !== null) await saveAiProposal(tx, { jobId, tripId: input.tripId, changes, base })
        await tx
            .update(tripAiJob)
            .set({ status: 'done', error: null, leaseId: null, leaseExpiresAt: null, completedAt: new Date() })
            .where(eq(tripAiJob.id, jobId))
        await closeDispatch(tx, jobId)
        return 'done'
    })
}

const toErrorCode = (error: unknown): AiJobErrorCode => (isApiError(error) ? aiJobErrorCodeSchema.parse(error.code) : 'AI_JOB_FAILED')

const getMaxAttempts = (error: unknown) => (isApiError(error) ? MAX_ATTEMPTS_BY_CODE.get(error.code) : undefined) ?? MAX_ATTEMPTS

const saveFailure = (claim: Claim, error: unknown, paidRun: PaidRun | null) =>
    getDb().transaction(async (tx): Promise<JobResult> => {
        if (!(await lockLease(tx, claim))) return 'busy'
        const { jobId, attempts } = claim
        const code = toErrorCode(error)
        const canRetry = attempts < getMaxAttempts(error)
        if (paidRun !== null) await addAiUsage(tx, toUsageSource(jobId, paidRun.input), paidRun.answer)
        await tx
            .update(tripAiJob)
            .set({ status: canRetry ? 'queued' : 'failed', error: canRetry ? null : code, leaseId: null, leaseExpiresAt: null })
            .where(eq(tripAiJob.id, jobId))
        await tx
            .update(tripAiDispatch)
            .set({
                status: 'failed',
                leaseId: null,
                leaseExpiresAt: null,
                nextAttemptAt: canRetry ? new Date(Date.now() + RETRY_DELAY_MS) : null,
                lastError: code,
            })
            .where(eq(tripAiDispatch.jobId, jobId))
        return 'failed'
    })

const runClaimedJob = async (claim: Claim) => {
    let paidRun: PaidRun | null = null
    try {
        const input = await findAiJobInput(claim.jobId)
        if (input === null) throw createAiError('AI_JOB_FAILED')
        const { base, context } = await readAiTripContext(input.userId, input.tripId)
        const { provider, model, reasoningEffort } = input
        const apiKey = await getAiKeySecret(input.userId, provider)
        const answer = await generateProviderText({ provider, apiKey, model, reasoningEffort, prompt: createPrompt(input, context) })
        paidRun = { input, answer }
        return await saveResult(claim, paidRun, base)
    } catch (error) {
        if (!isApiError(error)) console.error('[trip-ai] 작업 실행 실패', toLoggableError(error))
        return saveFailure(claim, error, paidRun)
    }
}

/**
 * Runs one job of the queue and saves its result. It never throws: a run that cannot reach the database is logged and starts again when its lease ends.
 * `busy` means that nothing was saved, because the server is full or stopping, another run holds the job, or its time has not come. The cron job picks such a job up later.
 */
export const runTripAiJob = async (jobId: string): Promise<JobResult> => {
    const state = getRunnerState()
    if (state.isStopping || state.runningCount >= MAX_RUNNING_JOBS) return 'busy'
    state.runningCount += 1
    try {
        const claim = await claimJob(jobId)
        return typeof claim === 'string' ? claim : await runClaimedJob(claim)
    } catch (error) {
        console.error('[trip-ai] 작업 상태를 저장하지 못함', toLoggableError(error))
        return 'failed'
    } finally {
        state.runningCount -= 1
    }
}

const closeExhaustedJobs = () =>
    getDb().transaction(async (tx) => {
        const rows = await tx
            .select({ jobId: tripAiDispatch.jobId })
            .from(tripAiDispatch)
            .where(and(createDueFilter(new Date()), gte(tripAiDispatch.attempts, MAX_ATTEMPTS)))
            .for('update', { skipLocked: true })
        if (rows.length === 0) return
        const jobIds = rows.map(({ jobId }) => jobId)
        const code: AiJobErrorCode = 'AI_JOB_FAILED'
        await tx
            .update(tripAiJob)
            .set({ status: 'failed', error: code, leaseId: null, leaseExpiresAt: null })
            .where(and(inArray(tripAiJob.id, jobIds), inArray(tripAiJob.status, ['queued', 'running'])))
        await tx
            .update(tripAiDispatch)
            .set({ status: 'failed', leaseId: null, leaseExpiresAt: null, nextAttemptAt: null, lastError: code })
            .where(inArray(tripAiDispatch.jobId, jobIds))
    })

/** Ends the jobs that used up their attempts, then runs the waiting ones, oldest first. Resolves when those runs have ended, so a request must not wait for it. */
export const runPendingTripAiJobs = async (limit = PENDING_BATCH_SIZE) => {
    await closeExhaustedJobs()
    const rows = await getDb()
        .select({ jobId: tripAiDispatch.jobId })
        .from(tripAiDispatch)
        .where(and(createDueFilter(new Date()), lt(tripAiDispatch.attempts, MAX_ATTEMPTS)))
        .orderBy(asc(tripAiDispatch.createdAt))
        .limit(limit)

    const waiting = rows.values()
    const results: JobResult[] = []
    const runWaiting = async () => {
        for (const { jobId } of waiting) results.push(await runTripAiJob(jobId))
    }
    await Promise.all(Array.from({ length: MAX_RUNNING_JOBS }, runWaiting))
    return { attempted: rows.length, completed: results.filter((result) => result === 'done').length }
}

/** Puts a job that failed for good back into the queue, so that its question is answered without being asked twice. */
export const retryTripAiJob = async (userId: string, jobId: string) => {
    const [owner] = await getDb()
        .select({ userId: tripAiConversation.userId, tripId: tripAiConversation.tripId, conversationId: tripAiJob.conversationId })
        .from(tripAiJob)
        .innerJoin(tripAiConversation, eq(tripAiJob.conversationId, tripAiConversation.id))
        .where(eq(tripAiJob.id, jobId))
    if (owner?.userId !== userId) throw new ApiError('NOT_FOUND', 'error.aiJobNotFound')
    await assertTripAccess(owner.tripId, userId, 'view')

    await getDb().transaction(async (tx) => {
        await lockDispatch(tx, jobId)
        const [job] = await tx.select({ status: tripAiJob.status }).from(tripAiJob).where(eq(tripAiJob.id, jobId)).for('update')
        if (job?.status !== 'failed') return
        await tx.update(tripAiJob).set({ status: 'queued', error: null }).where(eq(tripAiJob.id, jobId))
        await tx
            .update(tripAiDispatch)
            .set({ status: 'queued', attempts: 0, leaseId: null, leaseExpiresAt: null, nextAttemptAt: null, lastError: null })
            .where(eq(tripAiDispatch.jobId, jobId))
    })
    return { jobId, conversationId: owner.conversationId }
}
