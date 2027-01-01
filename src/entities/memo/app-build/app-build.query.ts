import { queryOptions } from '@tanstack/react-query'
import { appBuildApi } from '@entities/memo/app-build/app-build.api'
import { MEMO_QUERY_KEY } from '@shared/memo/query/query-key'

export const appBuildsQueryOptions = () =>
    queryOptions({ queryKey: MEMO_QUERY_KEY.APP_BUILDS, queryFn: ({ signal }) => appBuildApi.list(signal), retry: false })
