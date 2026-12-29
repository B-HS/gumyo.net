import { queryOptions } from '@tanstack/react-query'
import { z } from 'zod'
import type { MemoFilter } from '@entities/memo/filter/filter'
import { memoPageSchema } from '@entities/memo/page/page.schema'
import { createApiDataSchema } from '@shared/api/api-envelope'
import { clientFetch } from '@shared/api/client-fetch'
import { createHubUrl } from '@shared/api/hub-url'
import { MEMO_QUERY_KEY } from '@shared/memo/query/query-key'

const LIMIT = 50
const STALE_TIME_MS = 30_000

/** `excerpt` is the text around the first word. It is missing when only the title fits. */
const foundPageSchema = memoPageSchema.extend({ excerpt: z.string().optional() })
const foundPagesSchema = createApiDataSchema(z.object({ items: z.array(foundPageSchema), nextCursor: z.string().nullable() }))

export type FoundMemoPage = z.infer<typeof foundPageSchema>

/** Looks through titles, texts and what was read in files. */
export const memoSearchQueryOptions = (words: string, filter: MemoFilter) =>
    queryOptions({
        queryKey: MEMO_QUERY_KEY.SEARCH(words, filter),
        queryFn: ({ signal }) =>
            clientFetch(createHubUrl('/api/memo/pages/query'), foundPagesSchema, {
                method: 'POST',
                body: {
                    text: words === '' ? undefined : words,
                    filter: filter.conditions.length === 0 ? undefined : filter,
                    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
                    limit: LIMIT,
                },
                signal,
            }),
        staleTime: STALE_TIME_MS,
        retry: false,
    })
