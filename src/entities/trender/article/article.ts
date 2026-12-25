import 'server-only'
import { dehydrate } from '@tanstack/react-query'
import { cache } from 'react'
import { type ArticleListFilter, articleListQueryOptions, createArticleCondition } from '@entities/trender/article/article.query'
import {
    articleDetailApiSchema,
    articlePageApiSchema,
    articleSourceListApiSchema,
    articleSummaryApiSchema,
} from '@entities/trender/article/article.schema'
import { TRENDER_CACHE_TAG } from '@entities/trender/trender-cache-tag.constant'
import type { HubRequest } from '@shared/api/client-fetch'
import { fetchPublic, fetchPublicOrNull } from '@shared/api/hub-server-fetch'
import { getQueryClient } from '@shared/query/query-client'
import type { Lang } from '@shared/trender/constants/article-filter'
import { sourceLabel } from '@shared/trender/lib/source-label'

const LIST_REVALIDATE_SECONDS = 60
const DETAIL_REVALIDATE_SECONDS = 600

const fetchArticleData: HubRequest = (path, schema, query) =>
    fetchPublic(path, schema, {
        query,
        tags: [TRENDER_CACHE_TAG.ARTICLES],
        revalidate: LIST_REVALIDATE_SECONDS,
        isPerVisitor: query?.q !== undefined,
    })

/** Reads the newest articles without paging. */
export const getArticles = async (filter: ArticleListFilter, limit: number) => {
    const { articles } = await fetchArticleData('/api/trender/articles', articlePageApiSchema, { ...createArticleCondition(filter), limit })
    return articles
}

/**
 * Reads the first page for `HydrationBoundary`, so the browser goes on from the second page with `articleListQueryOptions`.
 * It throws an `ApiError` when the hub fails, with status 429 when the visitor searched too often.
 */
export const getArticleListState = async (filter: ArticleListFilter) => {
    const queryClient = getQueryClient()
    await queryClient.fetchInfiniteQuery(articleListQueryOptions(filter, fetchArticleData))
    return dehydrate(queryClient)
}

/** Lists the sources of a language. Sources of the same publisher are one option, whose value is the joined ids, such as `1,5`. */
export const getArticleSourceOptions = async (lang: Lang) => {
    const sources = await fetchArticleData('/api/trender/sources', articleSourceListApiSchema, { lang })
    return [...Map.groupBy(sources, ({ value }) => sourceLabel(value))].map(([label, group]) => ({
        value: group.map(({ id }) => id).join(','),
        label,
    }))
}

export const getArticleSummary = async () => fetchArticleData('/api/trender/summary', articleSummaryApiSchema)

export const getArticle = cache(async (articleId: number) =>
    fetchPublicOrNull(`/api/trender/articles/${articleId}`, articleDetailApiSchema, {
        tags: [TRENDER_CACHE_TAG.ARTICLE(articleId)],
        revalidate: DETAIL_REVALIDATE_SECONDS,
    }),
)
