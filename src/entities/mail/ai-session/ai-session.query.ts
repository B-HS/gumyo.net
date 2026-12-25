'use client'

import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query'
import { refreshAiModels } from '@entities/ai/ai.api'
import { createAiSession, deleteAiSession, getAiSessionMessages, getAiSessions, updateAiSession } from '@entities/mail/ai-session/ai-session.api'
import type { AiSession } from '@entities/mail/ai-session/ai-session.schema'
import { MAIL_QUERY_KEY } from '@shared/mail/query/query-key'
import { QUERY_KEY } from '@shared/query/query-key'

const SESSION_LIST_STALE_TIME_MS = 5 * 60_000

export const aiSessionsQueryOptions = (featureKey: string) =>
    queryOptions({
        queryKey: MAIL_QUERY_KEY.AI_SESSION.LIST(featureKey),
        queryFn: () => getAiSessions(featureKey),
        staleTime: SESSION_LIST_STALE_TIME_MS,
        refetchOnWindowFocus: false,
    })

export const aiSessionMessagesQueryOptions = (sessionId: string) =>
    queryOptions({
        queryKey: MAIL_QUERY_KEY.AI_SESSION.MESSAGES(sessionId),
        queryFn: () => getAiSessionMessages(sessionId),
        refetchOnWindowFocus: false,
    })

const useSaveAiSession = <Input>(mutationFn: (input: Input) => Promise<AiSession>) => {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (input: Input) => mutationFn(input),
        networkMode: 'always',
        onSuccess: ({ featureKey }) => {
            queryClient.invalidateQueries({ queryKey: MAIL_QUERY_KEY.AI_SESSION.LIST(featureKey ?? '') })
        },
    })
}

/** Starts a stored conversation. The failure toast of every mutation in this file comes from the site, not from the hook. */
export const useCreateAiSession = () => useSaveAiSession(createAiSession)

export const useUpdateAiSession = () => useSaveAiSession(updateAiSession)

export const useDeleteAiSession = (featureKey: string, { isSilent = false }: { isSilent?: boolean } = {}) => {
    const queryClient = useQueryClient()

    return useMutation({
        meta: { suppressErrorToast: isSilent },
        mutationFn: (sessionId: string) => deleteAiSession(sessionId),
        networkMode: 'always',
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: MAIL_QUERY_KEY.AI_SESSION.LIST(featureKey) })
        },
    })
}

/** Fetches the models of a provider again. Unlike the shared hook it shows no Korean toast, because this site has two languages. */
export const useRefreshMailAiModels = () => {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (provider: string) => refreshAiModels(provider),
        networkMode: 'always',
        onSuccess: (_result, provider) => {
            queryClient.invalidateQueries({ queryKey: QUERY_KEY.AI.MODELS(provider) })
        },
    })
}
