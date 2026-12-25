import { buildBreadcrumbNode, buildSiteNodes, getWebSite, getWebSiteReference, type JsonLdSiteSource } from '@features/blog/json-ld/site-json-ld'
import { type ArticleListSeoSource, buildArticleListTitle } from '@features/blog/seo/article-list-metadata'
import { ARTICLE_LIST_BREADCRUMB, SITE_LANGUAGE } from '@features/blog/seo/seo.constant'
import { createArticlePath, createCategoryListPath } from '@shared/blog/constants/article-path'
import { getBlogUrl } from '@shared/blog/server/get-blog-url'
import { getPageOffset } from '@shared/lib/pagination'
import { createCollectionPageNode } from '@shared/lib/seo/json-ld-nodes'

/** Returns `null` when the search limit left the page without a list, because there is nothing to describe. */
export const buildArticleListJsonLd = (source: ArticleListSeoSource, siteSource: JsonLdSiteSource) => {
    const { query, categories, result, canonicalPath } = source
    if (!result) return null

    const url = getBlogUrl(canonicalPath)
    const breadcrumbId = `${url}#breadcrumb`
    const { page, limit } = result.pagination
    const category = categories.find(({ id }) => id === query.categoryId)
    const posts = query.status ? [] : result.data

    return [
        createCollectionPageNode({
            '@id': `${url}#page`,
            url,
            'name': buildArticleListTitle(source),
            'inLanguage': SITE_LANGUAGE,
            'website': getWebSite(),
            'isPartOf': getWebSiteReference(),
            'breadcrumb': { '@id': breadcrumbId },
            'items': posts.map(({ postId, title }) => ({ name: title, url: getBlogUrl(createArticlePath(postId)) })),
            'startPosition': getPageOffset(page, limit) + 1,
        }),
        buildBreadcrumbNode(breadcrumbId, [
            ARTICLE_LIST_BREADCRUMB.HOME,
            ARTICLE_LIST_BREADCRUMB.ARTICLE,
            ...(category ? [{ name: category.label, path: createCategoryListPath(category.id) }] : []),
        ]),
        ...buildSiteNodes(siteSource),
    ]
}
