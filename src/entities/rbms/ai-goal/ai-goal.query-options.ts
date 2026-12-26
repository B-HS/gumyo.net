import { queryOptions } from '@tanstack/react-query'
import { z } from 'zod'
import { aiGoalPlanSchema, aiGoalSchema } from '@entities/rbms/ai-goal/ai-goal.schema'
import { createApiDataSchema } from '@shared/api/api-envelope'
import type { HubRequest } from '@shared/api/client-fetch'
import { fetchRbms } from '@shared/rbms/api/rbms-request'
import { RBMS_QUERY_KEY } from '@shared/rbms/query/query-key'

export const AI_GOAL_API_PATH = '/fe/me/ai/goals'

export const createAiGoalApiPath = (goalId: string) => `${AI_GOAL_API_PATH}/${encodeURIComponent(goalId)}`

export const aiGoalsQueryOptions = (request: HubRequest = fetchRbms) =>
    queryOptions({
        queryKey: RBMS_QUERY_KEY.AI.GOALS,
        queryFn: () => request(AI_GOAL_API_PATH, createApiDataSchema(z.array(aiGoalSchema))),
    })

export const aiGoalPlanQueryOptions = (goalId: string, request: HubRequest = fetchRbms) =>
    queryOptions({
        queryKey: [...RBMS_QUERY_KEY.AI.GOAL_PLAN, goalId],
        queryFn: () => request(`${createAiGoalApiPath(goalId)}/plan`, createApiDataSchema(aiGoalPlanSchema)),
    })
