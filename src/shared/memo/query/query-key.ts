import { QUERY_KEY } from '@shared/query/query-key'

/** Personal data starts with `viewer` so that the shared sign-out clears it. */
export const MEMO_QUERY_KEY = {
    BLOCKS: (pageId: string, revision: number) => [...QUERY_KEY.VIEWER.ALL, 'memo', 'blocks', pageId, revision] as const,
    TAG_REMOVAL: (name: string) => [...QUERY_KEY.VIEWER.ALL, 'memo', 'tag-removal', name] as const,
    FILTERED: (filter: unknown) => [...QUERY_KEY.VIEWER.ALL, 'memo', 'filtered', filter] as const,
    /** Every list of files, whatever kind it shows. */
    FILES: [...QUERY_KEY.VIEWER.ALL, 'memo', 'files'] as const,
    FILES_OF: (kind: string | null) => [...QUERY_KEY.VIEWER.ALL, 'memo', 'files', kind] as const,
    /** What the user has published. */
    PUBLICATIONS: [...QUERY_KEY.VIEWER.ALL, 'memo', 'publications'] as const,
    WEBHOOKS: [...QUERY_KEY.VIEWER.ALL, 'memo', 'webhooks'] as const,
    /** What was sent to a webhook. */
    DELIVERIES: (webhookId: string) => [...QUERY_KEY.VIEWER.ALL, 'memo', 'deliveries', webhookId] as const,
    HISTORY: (pageId: string) => [...QUERY_KEY.VIEWER.ALL, 'memo', 'history', pageId] as const,
    VERSION: (pageId: string, versionId: string) => [...QUERY_KEY.VIEWER.ALL, 'memo', 'version', pageId, versionId] as const,
    COMPARISON: (pageId: string, versionId: string, earlierId: string | null) =>
        [...QUERY_KEY.VIEWER.ALL, 'memo', 'comparison', pageId, versionId, earlierId] as const,
    SEARCH: (words: string, filter: unknown) => [...QUERY_KEY.VIEWER.ALL, 'memo', 'search', words, filter] as const,
} as const
