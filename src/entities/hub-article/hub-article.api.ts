import { articleBodyApiSchema, bookmarkedArticlePageApiSchema } from '@entities/hub-article/hub-article.schema'
import { clientFetch, REQUEST_TIMEOUT_MS } from '@shared/api/client-fetch'
import { createHubUrl } from '@shared/api/hub-url'

const PAGE_SIZE = 50

export const hubArticleApi = {
    /** The articles that the user has bookmarked, the newest first. */
    listBookmarked: (cursor: string, signal?: AbortSignal) =>
        clientFetch(createHubUrl('/api/trender/bookmarks', { cursor, limit: PAGE_SIZE }), bookmarkedArticlePageApiSchema, { signal }),
    read: (articleId: number) =>
        clientFetch(createHubUrl(`/api/trender/articles/${articleId}`), articleBodyApiSchema, { timeoutMs: REQUEST_TIMEOUT_MS }),
}
