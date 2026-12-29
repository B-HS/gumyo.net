import { keepPreviousData, queryOptions } from '@tanstack/react-query'
import { z } from 'zod'
import { memoBlockSchema } from '@entities/memo/body/body.schema'
import { createApiDataSchema } from '@shared/api/api-envelope'
import { fetchHub } from '@shared/api/client-fetch'
import { MEMO_QUERY_KEY } from '@shared/memo/query/query-key'

const blocksSchema = createApiDataSchema(z.array(memoBlockSchema))

/** Reads the text of a page as blocks. `revision` is its `documentRevision`, so the text is read again when it has changed. */
export const memoBlocksQueryOptions = (pageId: string, revision: number) =>
    queryOptions({
        queryKey: MEMO_QUERY_KEY.BLOCKS(pageId, revision),
        queryFn: () => fetchHub(`/api/memo/pages/${encodeURIComponent(pageId)}/blocks`, blocksSchema),
        staleTime: Infinity,
        placeholderData: (previous, query) => (query?.queryKey.at(-2) === pageId ? keepPreviousData(previous) : undefined),
    })
