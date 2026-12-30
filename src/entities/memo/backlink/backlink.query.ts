import { queryOptions } from '@tanstack/react-query'
import { z } from 'zod'
import { createApiDataSchema } from '@shared/api/api-envelope'
import { fetchHub } from '@shared/api/client-fetch'
import { MEMO_QUERY_KEY } from '@shared/memo/query/query-key'

/** The hub lists no more of them. */
export const BACKLINK_LIMIT = 200

const backlinkSchema = z.object({ pageId: z.string(), title: z.string(), blockId: z.string().nullable(), text: z.string() })
const backlinksSchema = createApiDataSchema(z.array(backlinkSchema))

export type Backlink = z.infer<typeof backlinkSchema>

/** The places in other memos that point to a page. */
export const backlinksQueryOptions = (pageId: string) =>
    queryOptions({
        queryKey: MEMO_QUERY_KEY.BACKLINKS(pageId),
        queryFn: () => fetchHub(`/api/memo/pages/${encodeURIComponent(pageId)}/backlinks`, backlinksSchema),
    })
