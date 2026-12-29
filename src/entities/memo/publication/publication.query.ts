import { queryOptions } from '@tanstack/react-query'
import { publicationApi } from '@entities/memo/publication/publication.api'
import { MEMO_QUERY_KEY } from '@shared/memo/query/query-key'

export const publicationsQueryOptions = () =>
    queryOptions({ queryKey: MEMO_QUERY_KEY.PUBLICATIONS, queryFn: ({ signal }) => publicationApi.list(signal), retry: false })
