import { ARTICLE_LIST_PARAM, ARTICLE_LIST_STATUSES } from '@features/blog/article-list/article-list.constant'
import type { ArticleListSearchParams } from '@features/blog/article-list/article-list-query.type'
import { readFirstParam } from '@shared/lib/search-params'

export const parseArticleListStatus = (params: ArticleListSearchParams) => {
    const requestedStatus = readFirstParam(params[ARTICLE_LIST_PARAM.STATUS])

    return ARTICLE_LIST_STATUSES.find((status) => status === requestedStatus)
}
