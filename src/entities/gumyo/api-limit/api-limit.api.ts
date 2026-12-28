import { apiLimitOverviewSchema } from '@entities/gumyo/api-limit/api-limit.schema'
import { createApiDataSchema } from '@shared/api/api-envelope'
import { clientFetch, fetchHub } from '@shared/api/client-fetch'
import { createHubUrl } from '@shared/api/hub-url'

const LIMIT_PATH = '/api/admin/api-limits'

const overviewApiSchema = createApiDataSchema(apiLimitOverviewSchema)

const createUserLimitUrl = (userId: string) => createHubUrl(`${LIMIT_PATH}/users/${encodeURIComponent(userId)}`)

export const getApiLimits = async (request = fetchHub) => request(LIMIT_PATH, overviewApiSchema)

export const updateDefaultApiLimit = async (perMinute: number) =>
    clientFetch(createHubUrl(`${LIMIT_PATH}/default`), overviewApiSchema, { method: 'PUT', body: { perMinute } })

export const updateUserApiLimit = async ({ userId, perMinute }: { userId: string; perMinute: number }) =>
    clientFetch(createUserLimitUrl(userId), overviewApiSchema, { method: 'PUT', body: { perMinute } })

export const resetUserApiLimit = async (userId: string) => clientFetch(createUserLimitUrl(userId), overviewApiSchema, { method: 'DELETE' })
