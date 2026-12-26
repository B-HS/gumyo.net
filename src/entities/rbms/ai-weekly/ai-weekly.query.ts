'use client'

import { AI_WEEKLY_API_PATH } from '@entities/rbms/ai-weekly/ai-weekly.query-options'
import { aiWeeklySchema } from '@entities/rbms/ai-weekly/ai-weekly.schema'
import { useAiInterpretation } from '@entities/rbms/ai/use-ai-interpretation'
import { RBMS_QUERY_KEY } from '@shared/rbms/query/query-key'

export const useInterpretAiWeekly = () =>
    useAiInterpretation<{ week?: string }, ReturnType<typeof aiWeeklySchema.shape.ai.unwrap>>({
        createPath: () => AI_WEEKLY_API_PATH,
        schema: aiWeeklySchema.shape.ai.unwrap(),
        queryKey: RBMS_QUERY_KEY.AI.WEEKLY,
    })
