import { queryOptions } from '@tanstack/react-query'
import { publicationApi } from '@entities/memo/publication/publication.api'
import { VISIT_DAYS } from '@entities/memo/publication/visits'
import { MEMO_QUERY_KEY } from '@shared/memo/query/query-key'

export const publicationsQueryOptions = () =>
    queryOptions({ queryKey: MEMO_QUERY_KEY.PUBLICATIONS, queryFn: ({ signal }) => publicationApi.list(signal), retry: false })

/** How often a published page was opened. */
export const visitsQueryOptions = (pageId: string) =>
    queryOptions({
        queryKey: MEMO_QUERY_KEY.VISITS(pageId),
        queryFn: ({ signal }) => publicationApi.readVisits(pageId, VISIT_DAYS, signal),
        retry: false,
    })
