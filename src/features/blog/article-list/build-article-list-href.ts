import { ARTICLE_LIST_PARAM, ARTICLE_NOTICE_PARAM_VALUE } from '@features/blog/article-list/article-list.constant'
import type { ArticleListQuery } from '@features/blog/article-list/article-list-query.type'
import { ARTICLE_LIST_PATH } from '@shared/blog/constants/article-path'
import { createSearch } from '@shared/lib/search-params'

export const buildArticleListHref = ({ categoryId, tagIds, keyword, isNoticeOnly, status, page }: ArticleListQuery) => {
    const search = createSearch({
        [ARTICLE_LIST_PARAM.CATEGORY]: categoryId,
        [ARTICLE_LIST_PARAM.TAGS]: tagIds.join(','),
        [ARTICLE_LIST_PARAM.KEYWORD]: keyword,
        [ARTICLE_LIST_PARAM.NOTICE]: isNoticeOnly ? ARTICLE_NOTICE_PARAM_VALUE : null,
        [ARTICLE_LIST_PARAM.STATUS]: status,
        [ARTICLE_LIST_PARAM.PAGE]: page > 1 ? page : null,
    })

    return `${ARTICLE_LIST_PATH}${search}`
}
