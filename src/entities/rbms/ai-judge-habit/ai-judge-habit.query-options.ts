import { queryOptions } from '@tanstack/react-query'
import { aiJudgeHabitSchema } from '@entities/rbms/ai-judge-habit/ai-judge-habit.schema'
import { createApiDataSchema } from '@shared/api/api-envelope'
import type { HubRequest } from '@shared/api/client-fetch'
import { fetchRbms } from '@shared/rbms/api/rbms-request'
import { RBMS_QUERY_KEY } from '@shared/rbms/query/query-key'

export const AI_JUDGE_HABIT_API_PATH = '/fe/me/ai/judge-habit'

export const aiJudgeHabitQueryOptions = (request: HubRequest = fetchRbms) =>
    queryOptions({
        queryKey: RBMS_QUERY_KEY.AI.JUDGE_HABIT,
        queryFn: () => request(AI_JUDGE_HABIT_API_PATH, createApiDataSchema(aiJudgeHabitSchema)),
    })
