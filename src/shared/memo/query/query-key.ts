import { QUERY_KEY } from '@shared/query/query-key'

/** Personal data starts with `viewer` so that the shared sign-out clears it. */
export const MEMO_QUERY_KEY = {
    BLOCKS: (pageId: string, revision: number) => [...QUERY_KEY.VIEWER.ALL, 'memo', 'blocks', pageId, revision] as const,
    TAG_REMOVAL: (name: string) => [...QUERY_KEY.VIEWER.ALL, 'memo', 'tag-removal', name] as const,
    FILTERED: (filter: unknown) => [...QUERY_KEY.VIEWER.ALL, 'memo', 'filtered', filter] as const,
    SEARCH: (words: string, filter: unknown) => [...QUERY_KEY.VIEWER.ALL, 'memo', 'search', words, filter] as const,
} as const
