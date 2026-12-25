import { infiniteQueryOptions } from '@tanstack/react-query'
import { articlePageApiSchema } from '@entities/trender/article/article.schema'
import { fetchHub, type HubRequest } from '@shared/api/client-fetch'
import type { Lang } from '@shared/trender/constants/article-filter'
import type { Vendor } from '@shared/trender/constants/vendor'
import type { ArticleSearch } from '@shared/trender/lib/article-search'
import { TRENDER_QUERY_KEY } from '@shared/trender/query/query-key'

const FIRST_CURSOR = ''

/** The hub needs a language unless a company is chosen. */
export type ArticleListFilter = Partial<Omit<ArticleSearch, 'lang'>> & ({ vendor: Vendor; lang?: Lang } | { vendor?: undefined; lang: Lang })

export const createArticleCondition = ({ vendor, lang, period, sourceIds = [], q }: ArticleListFilter) => ({
    vendor,
    lang,
    period,
    sourceIds: sourceIds.join(',') || undefined,
    q: q?.trim() || undefined,
})

/**
 * Lists articles page by page. A failed page is not requested again by itself, because the hub limits searches per visitor.
 * @param request - the server passes its own reader for the first page, and the browser reads the next pages with the default
 */
export const articleListQueryOptions = (filter: ArticleListFilter, request: HubRequest = fetchHub) => {
    const condition = createArticleCondition(filter)

    return infiniteQueryOptions({
        queryKey: TRENDER_QUERY_KEY.ARTICLES.LIST(condition),
        queryFn: ({ pageParam }) => request('/api/trender/articles', articlePageApiSchema, { ...condition, cursor: pageParam }),
        initialPageParam: FIRST_CURSOR,
        getNextPageParam: ({ nextCursor }) => nextCursor,
        refetchOnWindowFocus: false,
        retry: false,
    })
}
