import 'server-only'
import { and, desc, eq, gte, lte, sql, sum } from 'drizzle-orm'
import { listAiModels } from '@entities/trip/ai/ai-key.repository'
import { getProposalStatus } from '@entities/trip/ai/ai-proposal.repository'
import { createAiError, type ProviderAnswer } from '@entities/trip/ai/ai.provider'
import type { AiConversation, AiJobValues, AiTokenUsage } from '@entities/trip/ai/ai.type'
import { aiJobErrorCodeSchema, aiProposalChangeListSchema } from '@entities/trip/ai/ai.validate'
import type { TripTransaction } from '@entities/trip/trip/touch-trip'
import { assertTripAccess } from '@entities/trip/trip/trip.access'
import { ApiError } from '@shared/api/api-error'
import { createKstIso, toKstParts } from '@shared/lib/date'
import type { AiProvider } from '@shared/trip/constants/ai'
import { getDb, type Database } from '@shared/trip/server/db/client'
import { tripAiConversation, tripAiDispatch, tripAiJob, tripAiMessage, tripAiProposal, tripAiUsage } from '@shared/trip/server/db/schema/ai'

const RECENT_MESSAGE_LIMIT = 100

type JobSource = { jobId: string; conversationId: string; userId: string; provider: AiProvider; model: string }

const createConversationError = () => new ApiError('NOT_FOUND', 'error.aiConversationNotFound')

const assertAiModel = async (userId: string, { provider, model, reasoningEffort }: AiJobValues) => {
    const models = await listAiModels(userId, provider)
    const selected = models.find(({ id }) => id === model)
    if (!selected) throw createAiError('AI_MODEL_NOT_FOUND')
    if (reasoningEffort && !selected.reasoningEfforts.includes(reasoningEffort)) {
        throw new ApiError('VALIDATION_ERROR', 'error.aiReasoningUnsupported')
    }
}

const continueConversation = async (tx: TripTransaction, userId: string, conversationId: string, input: AiJobValues) => {
    const [conversation] = await tx
        .select({ userId: tripAiConversation.userId, tripId: tripAiConversation.tripId })
        .from(tripAiConversation)
        .where(eq(tripAiConversation.id, conversationId))
        .for('update')
    if (conversation?.userId !== userId || conversation.tripId !== input.tripId) throw createConversationError()
    await tx
        .update(tripAiConversation)
        .set({ provider: input.provider, model: input.model, reasoningEffort: input.reasoningEffort ?? null })
        .where(eq(tripAiConversation.id, conversationId))
    return conversationId
}

const startConversation = async (tx: TripTransaction, userId: string, { tripId, provider, model, reasoningEffort }: AiJobValues) => {
    const id = crypto.randomUUID()
    await tx.insert(tripAiConversation).values({ id, userId, tripId, provider, model, reasoningEffort: reasoningEffort ?? null })
    return id
}

/**
 * Saves the question, its job and the queue row in one transaction. The job stays queued when the first run never starts.
 * The times are set here because the default of the columns drops the milliseconds, which would mix up messages of the same second.
 */
export const createTripAiJob = async (userId: string, input: AiJobValues) => {
    await assertTripAccess(input.tripId, userId, 'view')
    await assertAiModel(userId, input)
    const jobId = crypto.randomUUID()
    const messageId = crypto.randomUUID()
    const createdAt = new Date()
    return getDb().transaction(async (tx) => {
        const conversationId =
            input.conversationId === undefined
                ? await startConversation(tx, userId, input)
                : await continueConversation(tx, userId, input.conversationId, input)
        await tx
            .insert(tripAiMessage)
            .values({ id: messageId, conversationId, role: 'user', content: input.prompt, provider: input.provider, model: input.model, createdAt })
        await tx.insert(tripAiJob).values({ id: jobId, conversationId, userMessageId: messageId, kind: input.kind, createdAt })
        await tx.insert(tripAiDispatch).values({ jobId })
        return { jobId, conversationId, messageId }
    })
}

/**
 * Reads what a job has to answer: its own question and the conversation up to it. Questions that were sent later are left out.
 * The provider and the model are those of the question, because a later question may have changed the ones of the conversation.
 */
export const findAiJobInput = async (jobId: string) => {
    const db = getDb()
    const [job] = await db
        .select({
            kind: tripAiJob.kind,
            conversationId: tripAiJob.conversationId,
            userId: tripAiConversation.userId,
            tripId: tripAiConversation.tripId,
            reasoningEffort: tripAiConversation.reasoningEffort,
            conversationProvider: tripAiConversation.provider,
            conversationModel: tripAiConversation.model,
            questionId: tripAiMessage.id,
            question: tripAiMessage.content,
            questionProvider: tripAiMessage.provider,
            questionModel: tripAiMessage.model,
            askedAt: tripAiMessage.createdAt,
        })
        .from(tripAiJob)
        .innerJoin(tripAiConversation, eq(tripAiJob.conversationId, tripAiConversation.id))
        .innerJoin(tripAiMessage, eq(tripAiJob.userMessageId, tripAiMessage.id))
        .where(eq(tripAiJob.id, jobId))
    if (!job) return null

    const { questionId, askedAt, conversationProvider, conversationModel, questionProvider, questionModel, reasoningEffort, ...rest } = job
    const recent = await db
        .select({ id: tripAiMessage.id, role: tripAiMessage.role, content: tripAiMessage.content })
        .from(tripAiMessage)
        .where(and(eq(tripAiMessage.conversationId, job.conversationId), lte(tripAiMessage.createdAt, askedAt)))
        .orderBy(desc(tripAiMessage.createdAt))
        .limit(RECENT_MESSAGE_LIMIT)
    const provider = questionProvider ?? conversationProvider
    const model = questionModel ?? conversationModel
    const isCurrentModel = provider === conversationProvider && model === conversationModel
    return {
        ...rest,
        provider,
        model,
        reasoningEffort: isCurrentModel ? reasoningEffort : null,
        history: recent
            .filter(({ id }) => id !== questionId)
            .reverse()
            .map(({ role, content }) => ({ role, content })),
    }
}

/** Adds the tokens of one run to the row of its job. Call it on its own when the answer is rejected, because those tokens are paid for as well. */
export const addAiUsage = async (db: Pick<Database, 'insert'>, source: JobSource, { inputTokens, outputTokens }: AiTokenUsage) => {
    await db
        .insert(tripAiUsage)
        .values({ ...source, inputTokens, outputTokens })
        .onDuplicateKeyUpdate({
            set: {
                inputTokens: sql`${tripAiUsage.inputTokens} + ${inputTokens}`,
                outputTokens: sql`${tripAiUsage.outputTokens} + ${outputTokens}`,
            },
        })
}

export const saveAiAnswer = async (tx: TripTransaction, { jobId, conversationId, provider, model }: JobSource, answer: ProviderAnswer) => {
    await tx.insert(tripAiMessage).values({
        conversationId,
        role: 'assistant',
        content: answer.text,
        jobId,
        provider,
        model,
        inputTokens: answer.inputTokens,
        outputTokens: answer.outputTokens,
        createdAt: new Date(),
    })
}

/** Returns the latest messages with their jobs and proposals. A conversation of somebody else counts as missing. */
export const getAiConversation = async (userId: string, conversationId: string): Promise<AiConversation> => {
    const db = getDb()
    const [conversation] = await db
        .select({ id: tripAiConversation.id, tripId: tripAiConversation.tripId })
        .from(tripAiConversation)
        .where(and(eq(tripAiConversation.id, conversationId), eq(tripAiConversation.userId, userId)))
    if (!conversation) throw createConversationError()

    const [messages, jobs] = await Promise.all([
        db
            .select({
                id: tripAiMessage.id,
                role: tripAiMessage.role,
                content: tripAiMessage.content,
                jobId: tripAiMessage.jobId,
                createdAt: tripAiMessage.createdAt,
            })
            .from(tripAiMessage)
            .where(eq(tripAiMessage.conversationId, conversationId))
            .orderBy(desc(tripAiMessage.createdAt))
            .limit(RECENT_MESSAGE_LIMIT),
        db
            .select({ job: tripAiJob, proposal: tripAiProposal })
            .from(tripAiJob)
            .leftJoin(tripAiProposal, eq(tripAiProposal.jobId, tripAiJob.id))
            .where(eq(tripAiJob.conversationId, conversationId))
            .orderBy(desc(tripAiJob.createdAt))
            .limit(RECENT_MESSAGE_LIMIT),
    ])
    return {
        ...conversation,
        messages: messages.reverse().map((message) => ({ ...message, createdAt: message.createdAt.toISOString() })),
        jobs: jobs.map(({ job, proposal }) => ({
            id: job.id,
            userMessageId: job.userMessageId,
            kind: job.kind,
            status: job.status,
            errorCode: job.error === null ? null : aiJobErrorCodeSchema.parse(job.error),
            proposalId: proposal?.id ?? null,
            createdAt: job.createdAt.toISOString(),
        })),
        proposals: jobs.flatMap(({ proposal }) =>
            proposal === null
                ? []
                : [
                      {
                          id: proposal.id,
                          jobId: proposal.jobId,
                          tripId: proposal.tripId,
                          status: getProposalStatus(proposal),
                          changes: aiProposalChangeListSchema.parse(proposal.changes),
                      },
                  ],
        ),
    }
}

export const getUsageMonthStart = (now: Date) => {
    const { year, month } = toKstParts(now.toISOString())
    return new Date(createKstIso(`${year}-${month}-01`, '00:00'))
}

/** Adds up the tokens of each provider since midnight in Korea on the first day of this month. */
export const getAiUsageSummary = (userId: string) =>
    getDb()
        .select({
            provider: tripAiUsage.provider,
            inputTokens: sum(tripAiUsage.inputTokens).mapWith(Number),
            outputTokens: sum(tripAiUsage.outputTokens).mapWith(Number),
        })
        .from(tripAiUsage)
        .where(and(eq(tripAiUsage.userId, userId), gte(tripAiUsage.createdAt, getUsageMonthStart(new Date()))))
        .groupBy(tripAiUsage.provider)
