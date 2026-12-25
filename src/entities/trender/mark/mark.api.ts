import { articlePageApiSchema } from '@entities/trender/article/article.schema'
import { articleViewApiSchema, bookmarkApiSchema, marksApiSchema } from '@entities/trender/mark/mark.schema'
import { clientFetch, fetchHub } from '@shared/api/client-fetch'
import { createHubUrl } from '@shared/api/hub-url'

const API_PATH = '/api/trender'
const MAX_MARK_ID_COUNT = 100
const BOOKMARK_PATH = { article: 'articles', report: 'reports' } as const

export type MarkTargets = { articleIds?: readonly number[]; reportIds?: readonly number[] }

export type BookmarkTarget = { type: keyof typeof BOOKMARK_PATH; id: number }

/** Asks which of the given articles and reports the visitor has read or bookmarked. The hub takes 100 ids of each kind, so more ids are asked in parts. */
export const getMarks = async ({ articleIds = [], reportIds = [] }: MarkTargets) => {
    const requestCount = Math.ceil(Math.max(articleIds.length, reportIds.length) / MAX_MARK_ID_COUNT)
    const parts = await Promise.all(
        Array.from({ length: requestCount }, (_, index) => {
            const range = [index * MAX_MARK_ID_COUNT, (index + 1) * MAX_MARK_ID_COUNT] as const
            return fetchHub(`${API_PATH}/marks`, marksApiSchema, {
                articleIds: articleIds.slice(...range).join(','),
                reportIds: reportIds.slice(...range).join(','),
            })
        }),
    )

    return {
        viewedArticleIds: parts.flatMap(({ viewedArticleIds }) => viewedArticleIds),
        bookmarkedArticleIds: parts.flatMap(({ bookmarkedArticleIds }) => bookmarkedArticleIds),
        bookmarkedReportIds: parts.flatMap(({ bookmarkedReportIds }) => bookmarkedReportIds),
    }
}

export const getBookmarkedArticles = async (cursor: string) => fetchHub(`${API_PATH}/bookmarks`, articlePageApiSchema, { cursor })

export const setBookmark = async ({ type, id }: BookmarkTarget, isBookmarked: boolean) =>
    clientFetch(createHubUrl(`${API_PATH}/${BOOKMARK_PATH[type]}/${id}/bookmark`), bookmarkApiSchema, { method: isBookmarked ? 'PUT' : 'DELETE' })

export const markArticleViewed = async (articleId: number) =>
    clientFetch(createHubUrl(`${API_PATH}/articles/${articleId}/view`), articleViewApiSchema, { method: 'PUT' })
