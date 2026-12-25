import type { HubQuery } from '@shared/api/hub-url'
import { QUERY_KEY } from '@shared/query/query-key'

const createViewerKey = (userId: string) => [...QUERY_KEY.VIEWER.ALL, 'trender', userId] as const
const createMarksKey = (userId: string) => [...createViewerKey(userId), 'marks'] as const

const sortIds = (ids: readonly number[]) => ids.toSorted((left, right) => left - right)

/** Personal data starts with `viewer` so that the shared sign-out clears it. */
export const TRENDER_QUERY_KEY = {
    ARTICLES: {
        ALL: ['trender', 'articles'],
        LIST: (condition: HubQuery) => ['trender', 'articles', condition] as const,
    },
    MARKS: {
        ALL: createMarksKey,
        LIST: (userId: string, { articleIds = [], reportIds = [] }: { articleIds?: readonly number[]; reportIds?: readonly number[] }) =>
            [...createMarksKey(userId), { articleIds: sortIds(articleIds), reportIds: sortIds(reportIds) }] as const,
    },
    BOOKMARKS: (userId: string) => [...createViewerKey(userId), 'bookmarks'] as const,
} as const
