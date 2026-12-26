'use client'

import { useQueryClient } from '@tanstack/react-query'
import { z } from 'zod'
import { AI_GOAL_API_PATH, createAiGoalApiPath } from '@entities/rbms/ai-goal/ai-goal.query-options'
import { type AiGoalInput, aiGoalPlanSchema, aiGoalSchema } from '@entities/rbms/ai-goal/ai-goal.schema'
import { useAiInterpretation } from '@entities/rbms/ai/use-ai-interpretation'
import { createApiDataSchema } from '@shared/api/api-envelope'
import { useToastMutation } from '@shared/hooks/use-toast-mutation'
import { sendRbms } from '@shared/rbms/api/rbms-request'
import { useMutationErrorMessage } from '@shared/rbms/hooks/use-api-error-message'
import { RBMS_QUERY_KEY } from '@shared/rbms/query/query-key'

export const useInterpretAiGoalPlan = () =>
    useAiInterpretation<{ goalId: string }, ReturnType<typeof aiGoalPlanSchema.shape.ai.unwrap>>({
        createPath: ({ goalId }) => `${createAiGoalApiPath(goalId)}/plan`,
        schema: aiGoalPlanSchema.shape.ai.unwrap(),
        queryKey: RBMS_QUERY_KEY.AI.GOAL_PLAN,
    })

export const useCreateAiGoal = () =>
    useToastMutation({
        mutationFn: (input: AiGoalInput) => sendRbms(AI_GOAL_API_PATH, createApiDataSchema(aiGoalSchema), { method: 'POST', body: input }),
        toErrorMessage: useMutationErrorMessage(),
        invalidate: [RBMS_QUERY_KEY.AI.GOALS],
    })

export const useArchiveAiGoal = () => {
    const queryClient = useQueryClient()

    return useToastMutation({
        mutationFn: (goalId: string) => sendRbms(createAiGoalApiPath(goalId), z.void(), { method: 'DELETE' }),
        toErrorMessage: useMutationErrorMessage(),
        invalidate: [RBMS_QUERY_KEY.AI.GOALS],
        onSuccess: () => queryClient.invalidateQueries({ queryKey: RBMS_QUERY_KEY.AI.GOAL_PLAN, refetchType: 'none' }),
    })
}
