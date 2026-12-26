'use client'

import { type QueryKey, queryOptions, skipToken } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import {
    applyAiProposalAction,
    createAiJobAction,
    decideAiProposalAction,
    deleteAiKeyAction,
    retryAiJobAction,
    saveAiKeyAction,
} from '@entities/trip/ai/ai.action'
import { fetchTripAiConversation, fetchTripAiModels } from '@entities/trip/ai/ai.api'
import type { AiJob } from '@entities/trip/ai/ai.type'
import { type ActionResult, runServerAction, unwrapActionResult } from '@shared/api/action-result'
import { useToastMutation } from '@shared/hooks/use-toast-mutation'
import type { AiProvider } from '@shared/trip/constants/ai'
import { translateError } from '@shared/trip/lib/translate-error'
import { TRIP_QUERY_KEY } from '@shared/trip/query/query-key'

const JOB_POLL_INTERVAL_MS = 3000

export const isAiJobPending = ({ status }: Pick<AiJob, 'status'>) => status === 'queued' || status === 'running'

/** Reads the messages, the jobs and the proposals of a conversation, every three seconds while a job is waiting or running. Nothing is requested before the first question. */
export const tripAiConversationQueryOptions = (conversationId: string | null) =>
    queryOptions({
        queryKey: TRIP_QUERY_KEY.AI.CONVERSATION(conversationId ?? ''),
        queryFn: conversationId === null ? skipToken : () => fetchTripAiConversation(conversationId),
        refetchInterval: ({ state }) => (state.data?.jobs.some(isAiJobPending) ? JOB_POLL_INTERVAL_MS : false),
        refetchIntervalInBackground: true,
    })

export const tripAiModelsQueryOptions = (provider: AiProvider) =>
    queryOptions({ queryKey: TRIP_QUERY_KEY.AI.MODELS(provider), queryFn: () => fetchTripAiModels(provider), retry: false })

const useAiMutation = <Input, Output>(
    action: (input: Input) => Promise<ActionResult<Output>>,
    invalidate: readonly QueryKey[] = [TRIP_QUERY_KEY.AI.ALL],
) => {
    const t = useTranslations()
    return useToastMutation({
        mutationFn: async (input: Input) => unwrapActionResult(await runServerAction(() => action(input))),
        toErrorMessage: (error) => translateError(t, error),
        invalidate,
    })
}

export const useSaveAiKey = () => useAiMutation(saveAiKeyAction)

export const useDeleteAiKey = () => useAiMutation(deleteAiKeyAction)

export const useCreateAiJob = () => useAiMutation(createAiJobAction)

/** Answers a failed question again without adding it to the conversation twice. Every run is paid for by the user. */
export const useRetryAiJob = () => useAiMutation(retryAiJobAction)

export const useDecideAiProposal = () => useAiMutation(decideAiProposalAction)

/** Writes the proposal into the trip and reads the trip again. `isPublic` tells whether the trip has a shared page to renew. */
export const useApplyAiProposal = () =>
    useAiMutation(
        ({ proposalId, isPublic }: { proposalId: string; isPublic: boolean }) => applyAiProposalAction(proposalId, isPublic),
        [TRIP_QUERY_KEY.AI.ALL, TRIP_QUERY_KEY.TRIP.ALL],
    )
