'use client'

import { AI_JUDGE_HABIT_API_PATH } from '@entities/rbms/ai-judge-habit/ai-judge-habit.query-options'
import { aiJudgeHabitSchema } from '@entities/rbms/ai-judge-habit/ai-judge-habit.schema'
import { useAiInterpretation } from '@entities/rbms/ai/use-ai-interpretation'
import { RBMS_QUERY_KEY } from '@shared/rbms/query/query-key'

export const useInterpretAiJudgeHabit = () =>
    useAiInterpretation<Record<string, never>, ReturnType<typeof aiJudgeHabitSchema.shape.ai.unwrap>>({
        createPath: () => AI_JUDGE_HABIT_API_PATH,
        schema: aiJudgeHabitSchema.shape.ai.unwrap(),
        queryKey: RBMS_QUERY_KEY.AI.JUDGE_HABIT,
    })
