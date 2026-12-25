import { queryOptions } from '@tanstack/react-query'
import { dashboardSchema } from '@entities/gumyo/dashboard/dashboard.schema'
import { createApiDataSchema } from '@shared/api/api-envelope'
import { fetchHub } from '@shared/api/client-fetch'
import { CONSOLE_QUERY_KEY } from '@shared/gumyo/query/query-key'

const DASHBOARD_PATH = '/api/admin/dashboard'

const dashboardApiSchema = createApiDataSchema(dashboardSchema)

export const dashboardQueryOptions = (request = fetchHub) =>
    queryOptions({ queryKey: CONSOLE_QUERY_KEY.DASHBOARD.ALL, queryFn: () => request(DASHBOARD_PATH, dashboardApiSchema) })
