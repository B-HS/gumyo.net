import { queryOptions } from '@tanstack/react-query'
import { automationApi } from '@entities/memo/automation/automation.api'
import { MEMO_QUERY_KEY } from '@shared/memo/query/query-key'

const FRESH_MS = 300_000

/** The buttons of a memo, or what happens by itself in a database. */
export const automationsQueryOptions = (pageId: string) =>
    queryOptions({
        queryKey: MEMO_QUERY_KEY.AUTOMATIONS(pageId),
        queryFn: ({ signal }) => automationApi.list(pageId, signal),
        staleTime: FRESH_MS,
        retry: false,
    })
