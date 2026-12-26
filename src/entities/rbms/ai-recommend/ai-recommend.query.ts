'use client'

import { useTranslations } from 'next-intl'
import { AI_PRACTICE_FOLDER_API_PATH, AI_RECOMMEND_API_PATH } from '@entities/rbms/ai-recommend/ai-recommend.query-options'
import {
    type AiPracticeFolderInput,
    aiPracticeFolderResultSchema,
    aiPracticeFolderViewSchema,
    type AiPracticeSource,
    aiRecommendViewSchema,
} from '@entities/rbms/ai-recommend/ai-recommend.schema'
import { useAiInterpretation } from '@entities/rbms/ai/use-ai-interpretation'
import { createApiDataSchema } from '@shared/api/api-envelope'
import { useToastMutation } from '@shared/hooks/use-toast-mutation'
import { sendRbms } from '@shared/rbms/api/rbms-request'
import { useMutationErrorMessage } from '@shared/rbms/hooks/use-api-error-message'
import { RBMS_QUERY_KEY } from '@shared/rbms/query/query-key'

export const useInterpretAiRecommend = () =>
    useAiInterpretation<{ table?: string }, ReturnType<typeof aiRecommendViewSchema.shape.ai.unwrap>>({
        createPath: () => AI_RECOMMEND_API_PATH,
        schema: aiRecommendViewSchema.shape.ai.unwrap(),
        queryKey: RBMS_QUERY_KEY.AI.RECOMMEND,
    })

export const usePreviewAiPracticeFolder = () =>
    useAiInterpretation<AiPracticeSource, ReturnType<typeof aiPracticeFolderViewSchema.shape.ai.unwrap>>({
        createPath: () => `${AI_PRACTICE_FOLDER_API_PATH}/preview`,
        schema: aiPracticeFolderViewSchema.shape.ai.unwrap(),
        queryKey: RBMS_QUERY_KEY.AI.PRACTICE_FOLDER,
    })

/** Creates the practice folder that the player confirmed, or updates it when it was made from the same preview. The game shows it after its next refresh. */
export const useCreateAiPracticeFolder = () => {
    const t = useTranslations('pages.ai.practiceFolder')

    return useToastMutation({
        mutationFn: (input: AiPracticeFolderInput) =>
            sendRbms(AI_PRACTICE_FOLDER_API_PATH, createApiDataSchema(aiPracticeFolderResultSchema), { method: 'POST', body: input }),
        successMessage: ({ outcome, name }) => t(outcome, { name }),
        toErrorMessage: useMutationErrorMessage(),
        invalidate: [RBMS_QUERY_KEY.FOLDER.ALL, RBMS_QUERY_KEY.AI.PRACTICE_FOLDER],
    })
}
