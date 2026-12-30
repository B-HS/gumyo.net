import { queryOptions } from '@tanstack/react-query'
import { z } from 'zod'
import type { MemoFilter } from '@entities/memo/filter/filter.schema'
import { memoPageSchema, type MemoSort } from '@entities/memo/page/page.schema'
import { createApiDataSchema } from '@shared/api/api-envelope'
import { clientFetch } from '@shared/api/client-fetch'
import { createHubUrl } from '@shared/api/hub-url'
import { getLocalTimeZone } from '@shared/lib/get-local-time-zone'
import { MEMO_QUERY_KEY } from '@shared/memo/query/query-key'

const LIMIT = 50
const FILTERED_LIMIT = 100
const FILTERED_MAX = 500
const STALE_TIME_MS = 30_000

/** `excerpt` is the text around the first word. It is missing when only the title fits. */
const foundPageSchema = memoPageSchema.extend({ excerpt: z.string().optional() })
const foundPagesSchema = createApiDataSchema(z.object({ items: z.array(foundPageSchema), nextCursor: z.string().nullable() }))

export type FoundMemoPage = z.infer<typeof foundPageSchema>

/** Looks through titles, texts and what was read in files. Without `sort` what fits best comes first. */
export const memoSearchQueryOptions = (words: string, filter: MemoFilter, sort: MemoSort | null = null) =>
    queryOptions({
        queryKey: MEMO_QUERY_KEY.SEARCH(words, filter, sort),
        queryFn: ({ signal }) =>
            clientFetch(createHubUrl('/api/memo/pages/query'), foundPagesSchema, {
                method: 'POST',
                body: {
                    text: words === '' ? undefined : words,
                    filter: filter.conditions.length === 0 ? undefined : filter,
                    sorts: sort === null ? undefined : [sort],
                    timeZone: getLocalTimeZone(),
                    limit: LIMIT,
                },
                signal,
            }),
        staleTime: STALE_TIME_MS,
        retry: false,
    })

const readFiltered = async (filter: MemoFilter, signal: AbortSignal, found: readonly string[] = [], cursor?: string): Promise<readonly string[]> => {
    const { items, nextCursor } = await clientFetch(createHubUrl('/api/memo/pages/query'), foundPagesSchema, {
        method: 'POST',
        body: { filter, timeZone: getLocalTimeZone(), limit: FILTERED_LIMIT, cursor },
        signal,
    })
    const ids = [...found, ...items.map(({ id }) => id)]
    return nextCursor === null || ids.length >= FILTERED_MAX ? ids : readFiltered(filter, signal, ids, nextCursor)
}

/** The ids of what fits a smart folder, for conditions that only the hub can check. Beyond the first 500 it stops. */
export const memoFilteredQueryOptions = (filter: MemoFilter) =>
    queryOptions({
        queryKey: MEMO_QUERY_KEY.FILTERED(filter),
        queryFn: ({ signal }) => readFiltered(filter, signal),
        staleTime: STALE_TIME_MS,
        retry: false,
    })
