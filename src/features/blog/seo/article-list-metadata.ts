import type { PostListItem } from '@entities/post/post.schema'
import type { ArticleListQuery } from '@features/blog/article-list/article-list-query.type'
import { createSiteOgImage, type SiteOgSource } from '@features/blog/seo/og-image-url'
import { RSS_ALTERNATE_TYPE, SITE_OG_IMAGE_ALT } from '@features/blog/seo/seo.constant'
import type { Paginated } from '@shared/api/api-envelope'
import { BLOG_NAME } from '@shared/blog/constants/owner'
import { createPageMetadata, NO_INDEX_FOLLOW_ROBOTS } from '@shared/lib/seo/create-page-metadata'

type ArticleListFilterOption = { id: number; label: string }

export type ArticleListSeoSource = {
    query: ArticleListQuery
    categories: readonly ArticleListFilterOption[]
    tags: readonly ArticleListFilterOption[]
    result?: Paginated<PostListItem>
    canonicalPath: string
}

const ARTICLE_LIST_BASE_TITLE = '글'
const ARTICLE_LIST_NOTICE_TITLE = '공지'

const findLabel = (options: readonly ArticleListFilterOption[], id: number | undefined) => options.find((option) => option.id === id)?.label

const formatTagLabels = ({ query, tags }: ArticleListSeoSource) =>
    query.tagIds
        .flatMap((tagId) => {
            const label = findLabel(tags, tagId)

            return label ? [`#${label}`] : []
        })
        .join(' ')

const buildBaseTitle = (source: ArticleListSeoSource) => {
    const { query, categories } = source
    const tagLabels = formatTagLabels(source)
    const categoryName = findLabel(categories, query.categoryId)

    if (query.keyword) return `"${query.keyword}" 검색`
    if (tagLabels) return `${tagLabels} ${ARTICLE_LIST_BASE_TITLE}`
    if (query.isNoticeOnly) return ARTICLE_LIST_NOTICE_TITLE
    if (categoryName) return `${categoryName} ${ARTICLE_LIST_BASE_TITLE}`

    return ARTICLE_LIST_BASE_TITLE
}

const buildBaseDescription = (source: ArticleListSeoSource) => {
    const { query, categories, result } = source
    const total = result ? ` ${result.pagination.total}편` : ''
    const tagLabels = formatTagLabels(source)
    const categoryName = findLabel(categories, query.categoryId)

    if (query.keyword) return `"${query.keyword}" 검색 결과 글${total}입니다.`
    if (tagLabels) return `${tagLabels} 태그가 붙은 글${total}입니다.`
    if (query.isNoticeOnly) return `${BLOG_NAME} 공지${total}입니다.`
    if (categoryName) return `${categoryName} 카테고리의 글${total}을 최신순으로 모았습니다.`

    return `${BLOG_NAME} 의 글${total}을 최신순으로 모았습니다.`
}

const buildDescription = (source: ArticleListSeoSource) => {
    const { page } = source.query
    const description = buildBaseDescription(source)
    if (page <= 1) return description

    return source.result ? `${description} ${page}/${source.result.pagination.totalPages}페이지.` : `${description} ${page}페이지.`
}

export const isArticleListIndexable = ({ keyword, tagIds, isNoticeOnly, status }: ArticleListQuery) =>
    !keyword && tagIds.length === 0 && !isNoticeOnly && !status

export const buildArticleListTitle = (source: ArticleListSeoSource) => {
    const title = buildBaseTitle(source)

    return source.query.page > 1 ? `${title} - ${source.query.page}페이지` : title
}

/** Builds the metadata of the post list. Leave `result` out when the search limit stopped the list, and the description has no counts. */
export const buildArticleListMetadata = (source: ArticleListSeoSource, ogSource: SiteOgSource) =>
    createPageMetadata('blog', {
        path: source.canonicalPath,
        title: buildArticleListTitle(source),
        description: buildDescription(source),
        image: createSiteOgImage(SITE_OG_IMAGE_ALT.ARTICLE_LIST, ogSource),
        types: RSS_ALTERNATE_TYPE,
        robots: isArticleListIndexable(source.query) ? undefined : NO_INDEX_FOLLOW_ROBOTS,
    })
