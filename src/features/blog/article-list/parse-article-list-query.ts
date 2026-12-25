import {
    ARTICLE_KEYWORD_MAX_LENGTH,
    ARTICLE_LIST_PAGE_MAX,
    ARTICLE_LIST_PARAM,
    ARTICLE_NOTICE_PARAM_VALUE,
    ARTICLE_TAG_FILTER_MAX,
    type ArticleListStatus,
} from '@features/blog/article-list/article-list.constant'
import type { ArticleListQuery, ArticleListSearchParams } from '@features/blog/article-list/article-list-query.type'
import { parsePositiveInt } from '@shared/lib/parse-positive-int'
import { readFirstParam } from '@shared/lib/search-params'

type ParseContext = {
    status?: ArticleListStatus
    categoryIds: readonly number[]
    tagIds: readonly number[]
}

const FIRST_PAGE = 1

const parseKnownId = (value: string, knownIds: readonly number[]) => {
    const id = parsePositiveInt(value)

    return id !== null && knownIds.includes(id) ? id : undefined
}

const parseTagIds = (value: string, knownTagIds: readonly number[]) => {
    const tagIds = value.split(',').flatMap((part) => parseKnownId(part.trim(), knownTagIds) ?? [])

    return [...new Set(tagIds)].slice(0, ARTICLE_TAG_FILTER_MAX)
}

const parseKeyword = (value: string) => Array.from(value.trim()).slice(0, ARTICLE_KEYWORD_MAX_LENGTH).join('') || undefined

/**
 * Reads the filters of the post list from the address. Malformed numbers and ids outside the given lists are dropped.
 * @param context - `status` is the one the visitor may use, and the ids are the options offered for that status
 */
export const parseArticleListQuery = (
    params: ArticleListSearchParams,
    { status, categoryIds, tagIds: knownTagIds }: ParseContext,
): ArticleListQuery => {
    const read = (name: string) => readFirstParam(params[name])
    const tagIds = read(ARTICLE_LIST_PARAM.TAGS) ?? read(ARTICLE_LIST_PARAM.LEGACY_TAG) ?? ''

    return {
        categoryId: parseKnownId(read(ARTICLE_LIST_PARAM.CATEGORY) ?? '', categoryIds),
        tagIds: parseTagIds(tagIds, knownTagIds),
        keyword: parseKeyword(read(ARTICLE_LIST_PARAM.KEYWORD) ?? ''),
        isNoticeOnly: read(ARTICLE_LIST_PARAM.NOTICE) === ARTICLE_NOTICE_PARAM_VALUE,
        status,
        page: Math.min(parsePositiveInt(read(ARTICLE_LIST_PARAM.PAGE) ?? '') ?? FIRST_PAGE, ARTICLE_LIST_PAGE_MAX),
    }
}
