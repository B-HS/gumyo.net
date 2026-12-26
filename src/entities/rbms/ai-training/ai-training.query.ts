'use client'

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { toast } from 'sonner'
import { AI_TRAINING_API_PATH, createAiTrainingApiPath } from '@entities/rbms/ai-training/ai-training.query-options'
import { type AiTrainingInput, trainingChartDetailSchema, trainingRemovedSchema } from '@entities/rbms/ai-training/ai-training.schema'
import { createApiDataSchema } from '@shared/api/api-envelope'
import { useToastMutation } from '@shared/hooks/use-toast-mutation'
import { sendRbms } from '@shared/rbms/api/rbms-request'
import { useMutationErrorMessage } from '@shared/rbms/hooks/use-api-error-message'
import { RBMS_QUERY_KEY } from '@shared/rbms/query/query-key'

const CREATED_QUERY_KEYS = [RBMS_QUERY_KEY.AI.USAGE, RBMS_QUERY_KEY.AI.TRAINING, RBMS_QUERY_KEY.FOLDER.ALL]

/**
 * Makes a training chart. The server asks the AI once and lays the chart out, which can take minutes.
 * A failure shows no toast. The panel shows it.
 */
export const useCreateAiTrainingChart = () => {
    const t = useTranslations('pages.ai.training')
    const queryClient = useQueryClient()

    return useMutation({
        networkMode: 'always',
        mutationFn: (input: AiTrainingInput) =>
            sendRbms(AI_TRAINING_API_PATH, createApiDataSchema(trainingChartDetailSchema), { method: 'POST', body: input }),
        onSuccess: ({ title }) => toast.success(t('created', { title })),
        onSettled: () => Promise.all(CREATED_QUERY_KEYS.map((queryKey) => queryClient.invalidateQueries({ queryKey }))),
    })
}

/** Deletes a training chart and takes it out of the folders. The plays, traces and replays stay. */
export const useRemoveAiTrainingChart = () => {
    const t = useTranslations('pages.ai.training')
    const queryClient = useQueryClient()

    return useToastMutation({
        mutationFn: (chartId: string) => sendRbms(createAiTrainingApiPath(chartId), createApiDataSchema(trainingRemovedSchema), { method: 'DELETE' }),
        successMessage: t('removed'),
        toErrorMessage: useMutationErrorMessage(),
        invalidate: [RBMS_QUERY_KEY.AI.TRAINING_LIST, RBMS_QUERY_KEY.FOLDER.ALL],
        onSuccess: (_removal, chartId) =>
            queryClient.invalidateQueries({ queryKey: RBMS_QUERY_KEY.AI.TRAINING_DETAIL(chartId), refetchType: 'none' }),
    })
}
