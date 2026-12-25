'use server'

import { after } from 'next/server'
import { z } from 'zod'
import { createTripAiJob } from '@entities/trip/ai/ai-conversation.repository'
import { retryTripAiJob, runTripAiJob } from '@entities/trip/ai/ai-job.runner'
import { deleteAiKey, saveAiKey } from '@entities/trip/ai/ai-key.repository'
import { applyAiProposal, decideAiProposal } from '@entities/trip/ai/ai-proposal.repository'
import type { AiJobInput, AiKeyInput, AiProposalDecision } from '@entities/trip/ai/ai.type'
import { aiJobInputSchema, aiKeyInputSchema, aiProposalDecisionSchema, aiProviderSchema } from '@entities/trip/ai/ai.validate'
import { requireUser } from '@entities/trip/auth/session.server'
import { expireTrip } from '@entities/trip/trip/expire-trip.server'
import { runAction } from '@shared/api/run-action'
import { revalidateSitePath } from '@shared/server/revalidate-site-path'
import type { AiProvider } from '@shared/trip/constants/ai'

const AI_SETTINGS_PAGE = '/[locale]/(shell)/settings/ai'

const idSchema = z.uuid()

const revalidateAiSettings = () => revalidateSitePath('trip', AI_SETTINGS_PAGE, 'page')

export const saveAiKeyAction = async (input: AiKeyInput) => {
    const user = await requireUser()
    return runAction(async () => {
        const { provider, key } = aiKeyInputSchema.parse(input)
        const status = await saveAiKey(user.id, provider, key)
        revalidateAiSettings()
        return status
    })
}

export const deleteAiKeyAction = async (provider: AiProvider) => {
    const user = await requireUser()
    return runAction(async () => {
        const target = aiProviderSchema.parse(provider)
        await deleteAiKey(user.id, target)
        revalidateAiSettings()
        return { provider: target }
    })
}

export const createAiJobAction = async (input: AiJobInput) => {
    const user = await requireUser()
    return runAction(async () => {
        const job = await createTripAiJob(user.id, aiJobInputSchema.parse(input))
        after(() => runTripAiJob(job.jobId))
        return job
    })
}

export const retryAiJobAction = async (jobId: string) => {
    const user = await requireUser()
    return runAction(async () => {
        const job = await retryTripAiJob(user.id, idSchema.parse(jobId))
        after(() => runTripAiJob(job.jobId))
        return job
    })
}

export const decideAiProposalAction = async (input: { proposalId: string; decision: AiProposalDecision }) => {
    const user = await requireUser()
    return runAction(async () => {
        const { proposalId, decision } = aiProposalDecisionSchema.parse(input)
        return decideAiProposal(user.id, proposalId, decision)
    })
}

export const applyAiProposalAction = async (proposalId: string) => {
    const user = await requireUser()
    return runAction(async () => {
        const applied = await applyAiProposal(user.id, idSchema.parse(proposalId))
        await expireTrip(applied.tripId)
        return applied
    })
}
