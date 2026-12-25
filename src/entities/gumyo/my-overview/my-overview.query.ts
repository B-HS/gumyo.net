import { queryOptions } from '@tanstack/react-query'
import { myOverviewSchema } from '@entities/gumyo/my-overview/my-overview.schema'
import { createApiDataSchema } from '@shared/api/api-envelope'
import { fetchHub } from '@shared/api/client-fetch'
import { CONSOLE_QUERY_KEY } from '@shared/gumyo/query/query-key'

const OVERVIEW_PATH = '/api/me/overview'

const overviewApiSchema = createApiDataSchema(myOverviewSchema)

export const myOverviewQueryOptions = (request = fetchHub) =>
    queryOptions({ queryKey: CONSOLE_QUERY_KEY.MY_OVERVIEW.ALL, queryFn: () => request(OVERVIEW_PATH, overviewApiSchema) })
