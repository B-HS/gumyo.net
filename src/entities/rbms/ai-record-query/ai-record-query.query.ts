'use client'

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { aiRecordQueryAnswerSchema, type AiRecordQueryPlan } from '@entities/rbms/ai-record-query/ai-record-query.schema'
import { createApiDataSchema } from '@shared/api/api-envelope'
import { useToastMutation } from '@shared/hooks/use-toast-mutation'
import { sendRbms } from '@shared/rbms/api/rbms-request'
import { useMutationErrorMessage } from '@shared/rbms/hooks/use-api-error-message'
import { RBMS_QUERY_KEY } from '@shared/rbms/query/query-key'

const RECORD_QUERY_API_PATH = '/fe/me/ai/record-query'

/**
 * Asks the AI once to turn a question into conditions. The answer also has the rows when the server accepts every condition.
 * Shows no toast. The panel shows the failure with the time to wait and the way to the settings.
 */
export const useAskAiRecordQuery = () => {
    const queryClient = useQueryClient()

    return useMutation({
        networkMode: 'always',
        mutationFn: (question: string) =>
            sendRbms(RECORD_QUERY_API_PATH, createApiDataSchema(aiRecordQueryAnswerSchema), { method: 'POST', body: { question } }),
        onSettled: () => queryClient.invalidateQueries({ queryKey: RBMS_QUERY_KEY.AI.USAGE }),
    })
}

/** Runs the conditions that the player edited, without the AI. */
export const useRunAiRecordQuery = () =>
    useToastMutation({
        mutationFn: (plan: AiRecordQueryPlan) =>
            sendRbms(`${RECORD_QUERY_API_PATH}/run`, createApiDataSchema(aiRecordQueryAnswerSchema), { method: 'POST', body: plan }),
        toErrorMessage: useMutationErrorMessage(),
    })
