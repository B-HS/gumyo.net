import 'server-only'
import { getHubSession } from '@entities/auth/session.server'
import { getCategoryList } from '@entities/category/category'
import { getPostFacets, getPostList } from '@entities/post/post'
import { getAdminPostCounts, getAdminPostFacets, getAdminPostList } from '@entities/post/post-admin'
import { getTagList } from '@entities/tag/tag'
import { ARTICLE_STATUS_TO_API, type ArticleListStatus } from '@features/blog/article-list/article-list.constant'
import type { ArticleFilterOption, ArticleListQuery, ArticleListSearchParams } from '@features/blog/article-list/article-list-query.type'
import { parseArticleListQuery } from '@features/blog/article-list/parse-article-list-query'
import { parseArticleListStatus } from '@features/blog/article-list/parse-article-list-status'
import { toPostListQuery } from '@features/blog/article-list/to-post-list-query'
import { isApiError } from '@shared/api/api-error'
import { HTTP_STATUS } from '@shared/constants/http-status'
import { isAdminRole } from '@shared/lib/is-admin-role'

const COUNT_ONLY_LIMIT = 1

const toFilterOptions = (options: readonly ArticleFilterOption[]) =>
    options.filter(({ count }) => count > 0).toSorted((a, b) => b.count - a.count || a.id - b.id)

const replaceCounts = (options: readonly ArticleFilterOption[], counts: ReadonlyMap<number, number>) =>
    options.map((option) => ({ ...option, count: counts.get(option.id) ?? 0 }))

const ignoreRateLimit = async <Result>(request: Promise<Result>) => {
    try {
        return await request
    } catch (error) {
        if (isApiError(error) && error.status === HTTP_STATUS.TOO_MANY_REQUESTS) return undefined
        throw error
    }
}

const readAllowedStatus = async (searchParams: ArticleListSearchParams) => {
    const status = parseArticleListStatus(searchParams)
    if (!status) return undefined

    const session = await getHubSession()
    return isAdminRole(session?.user.role) ? status : undefined
}

const loadPublicOptions = async () => {
    const [categories, tags] = await Promise.all([getCategoryList(), getTagList()])

    return {
        categories: toFilterOptions(categories.map(({ categoryId, category, postCount }) => ({ id: categoryId, label: category, count: postCount }))),
        tags: toFilterOptions(tags.map(({ tagId, tag, postCount }) => ({ id: tagId, label: tag, count: postCount }))),
        scopeTotal: undefined,
    }
}

const loadAdminOptions = async (status: ArticleListStatus) => {
    const { categories, tags, scopeTotal } = await getAdminPostFacets({ status: ARTICLE_STATUS_TO_API[status] })

    return {
        categories: toFilterOptions(categories.map(({ categoryId, category, count }) => ({ id: categoryId, label: category, count }))),
        tags: toFilterOptions(tags.map(({ tagId, tag, count }) => ({ id: tagId, label: tag, count }))),
        scopeTotal,
    }
}

const fetchPosts = async (query: ArticleListQuery) => {
    const listQuery = toPostListQuery(query)

    return query.status ? getAdminPostList({ ...listQuery, status: ARTICLE_STATUS_TO_API[query.status] }) : getPostList(listQuery)
}

const fetchFacets = async (query: ArticleListQuery) => {
    const filters = toPostListQuery(query)

    return query.status ? getAdminPostFacets({ ...filters, status: ARTICLE_STATUS_TO_API[query.status] }) : getPostFacets(filters)
}

const countPublicPosts = async () => (await getPostList({ limit: COUNT_ONLY_LIMIT })).pagination.total

/**
 * Loads the post list with its filters. Only an administrator gets the requested status, and anyone else gets the public list.
 * When the hub stops the search because of too many requests, `isSearchLimited` is true and `result` is missing. Other failures are thrown.
 */
export const loadArticleList = async (searchParams: ArticleListSearchParams) => {
    const status = await readAllowedStatus(searchParams)
    const options = status ? await loadAdminOptions(status) : await loadPublicOptions()
    const requestedQuery = parseArticleListQuery(searchParams, {
        status,
        categoryIds: options.categories.map(({ id }) => id),
        tagIds: options.tags.map(({ id }) => id),
    })
    const { categoryId, tagIds, keyword, isNoticeOnly, page } = requestedQuery
    const hasConditions = categoryId !== undefined || tagIds.length > 0 || keyword !== undefined || isNoticeOnly

    const [firstResult, facets, adminCounts] = await Promise.all([
        ignoreRateLimit(fetchPosts(requestedQuery)),
        hasConditions ? ignoreRateLimit(fetchFacets(requestedQuery)) : undefined,
        status ? getAdminPostCounts() : undefined,
    ])
    const totalPages = firstResult?.pagination.totalPages ?? 0
    const isPageOutOfRange = totalPages > 0 && page > totalPages
    const query = isPageOutOfRange ? { ...requestedQuery, page: totalPages } : requestedQuery
    const result = isPageOutOfRange ? await ignoreRateLimit(fetchPosts(query)) : firstResult
    const listTotal = hasConditions ? undefined : firstResult?.pagination.total
    const scopeTotal = options.scopeTotal ?? facets?.scopeTotal ?? listTotal ?? (await countPublicPosts())

    return {
        query,
        categories: facets
            ? replaceCounts(options.categories, new Map(facets.categories.map((category) => [category.categoryId, category.count])))
            : options.categories,
        tags: facets ? replaceCounts(options.tags, new Map(facets.tags.map((tag) => [tag.tagId, tag.count]))) : options.tags,
        result,
        isSearchLimited: result === undefined,
        scopeTotal,
        adminCounts,
        hasConditions,
    }
}

export type ArticleList = Awaited<ReturnType<typeof loadArticleList>>
