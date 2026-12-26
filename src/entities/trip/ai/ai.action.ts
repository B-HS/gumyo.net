'use server'

import { z } from 'zod'
import type { AiJobInput, AiKeyInput, AiProposalDecision } from '@entities/trip/ai/ai.type'
import {
    aiJobInputSchema,
    aiKeyInputSchema,
    aiKeyStatusSchema,
    aiProposalDecisionSchema,
    aiProposalStatusSchema,
    aiProviderSchema,
    appliedAiProposalSchema,
    createdAiJobSchema,
    queuedAiJobSchema,
} from '@entities/trip/ai/ai.validate'
import { expireSharePagesIf } from '@entities/trip/trip/expire-share-pages.server'
import { runTripAction } from '@entities/trip/trip/run-trip-action'
import { revalidateSitePath } from '@shared/server/revalidate-site-path'
import type { AiProvider } from '@shared/trip/constants/ai'

const AI_SETTINGS_PAGE = '/[locale]/(shell)/settings/ai'

const idSchema = z.uuid()

const revalidateAiSettings = () => revalidateSitePath('trip', AI_SETTINGS_PAGE, 'page')

export const saveAiKeyAction = async (input: AiKeyInput) =>
    runTripAction({
        createRequest: () => {
            const { provider, key } = aiKeyInputSchema.parse(input)
            return { method: 'PUT', path: `/ai/keys/${provider}`, body: { key } }
        },
        schema: aiKeyStatusSchema,
        onSaved: revalidateAiSettings,
    })

export const deleteAiKeyAction = async (provider: AiProvider) =>
    runTripAction({
        createRequest: () => ({ method: 'DELETE', path: `/ai/keys/${aiProviderSchema.parse(provider)}` }),
        schema: aiKeyStatusSchema.pick({ provider: true }),
        onSaved: revalidateAiSettings,
    })

/** Hands a question to the hub, which answers it later. The conversation shows the answer. */
export const createAiJobAction = async (input: AiJobInput) =>
    runTripAction({
        createRequest: () => ({ method: 'POST', path: '/ai/jobs', body: aiJobInputSchema.parse(input) }),
        schema: createdAiJobSchema,
    })

export const retryAiJobAction = async (jobId: string) =>
    runTripAction({ createRequest: () => ({ method: 'POST', path: `/ai/jobs/${idSchema.parse(jobId)}/retry` }), schema: queuedAiJobSchema })

export const decideAiProposalAction = async (input: { proposalId: string; decision: AiProposalDecision }) =>
    runTripAction({
        createRequest: () => {
            const { proposalId, decision } = aiProposalDecisionSchema.parse(input)
            return { method: 'POST', path: `/ai/proposals/${proposalId}/decision`, body: { decision } }
        },
        schema: aiProposalStatusSchema,
    })

/** Writes a proposal into its trip. `isPublic` works as for the saves of a trip. */
export const applyAiProposalAction = async (proposalId: string, isPublic = true) =>
    runTripAction({
        createRequest: () => ({ method: 'POST', path: `/ai/proposals/${idSchema.parse(proposalId)}/apply` }),
        schema: appliedAiProposalSchema,
        onSaved: expireSharePagesIf(isPublic),
    })
