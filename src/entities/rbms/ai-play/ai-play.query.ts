'use client'

import { useQuery } from '@tanstack/react-query'
import { AI_SHARE_SETTING_API_PATH, aiCompareQueryOptions, createAiPlayApiPath } from '@entities/rbms/ai-play/ai-play.query-options'
import { aiCoachSchema, aiCompareSchema, type AiCompareTarget, aiShareSettingSchema } from '@entities/rbms/ai-play/ai-play.schema'
import { useAiInterpretation } from '@entities/rbms/ai/use-ai-interpretation'
import { createApiDataSchema } from '@shared/api/api-envelope'
import { useToastMutation } from '@shared/hooks/use-toast-mutation'
import { sendRbms } from '@shared/rbms/api/rbms-request'
import { useMutationErrorMessage } from '@shared/rbms/hooks/use-api-error-message'
import { RBMS_QUERY_KEY } from '@shared/rbms/query/query-key'

/** Compares a play with another one. The last comparison of the same play stays while another target loads. */
export const useAiCompare = (scoreId: string, target: AiCompareTarget) =>
    useQuery({
        ...aiCompareQueryOptions(scoreId, target),
        placeholderData: (previous) => (previous?.base.score_id === scoreId ? previous : undefined),
    })

export const useInterpretAiCoach = (scoreId: string) =>
    useAiInterpretation<Record<string, never>, ReturnType<typeof aiCoachSchema.shape.ai.unwrap>>({
        createPath: () => createAiPlayApiPath(scoreId, 'coach'),
        schema: aiCoachSchema.shape.ai.unwrap(),
        queryKey: RBMS_QUERY_KEY.AI.COACH,
    })

export const useInterpretAiCompare = (scoreId: string) =>
    useAiInterpretation<AiCompareTarget, ReturnType<typeof aiCompareSchema.shape.ai.unwrap>>({
        createPath: () => createAiPlayApiPath(scoreId, 'compare'),
        schema: aiCompareSchema.shape.ai.unwrap(),
        queryKey: RBMS_QUERY_KEY.AI.COMPARE,
    })

/** Turns sharing segment totals with rivals on or off. The comparisons read it, so they are read again. */
export const useSaveAiShareSetting = () =>
    useToastMutation({
        mutationFn: (isShared: boolean) =>
            sendRbms(AI_SHARE_SETTING_API_PATH, createApiDataSchema(aiShareSettingSchema), { method: 'PUT', body: { rival_segments: isShared } }),
        toErrorMessage: useMutationErrorMessage(),
        invalidate: [RBMS_QUERY_KEY.AI.SHARING, RBMS_QUERY_KEY.AI.COMPARE],
    })
