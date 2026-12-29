import { QUERY_KEY } from '@shared/query/query-key'

/** Personal data starts with `viewer` so that the shared sign-out clears it. */
export const MEMO_QUERY_KEY = {
    BLOCKS: (pageId: string, revision: number) => [...QUERY_KEY.VIEWER.ALL, 'memo', 'blocks', pageId, revision] as const,
} as const
