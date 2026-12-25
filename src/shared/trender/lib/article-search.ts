import { parsePositiveInt } from '@shared/lib/parse-positive-int'
import { createSearch, readFirstParam } from '@shared/lib/search-params'
import {
    DEFAULT_LANG,
    LANG_OPTIONS,
    MAX_KEYWORD_LENGTH,
    MAX_SOURCE_COUNT,
    PERIOD_OPTIONS,
    type Lang,
    type Period,
} from '@shared/trender/constants/article-filter'

const SOURCE_SEPARATOR = ','

type SearchParams = Record<string, string | string[] | undefined>

export type ArticleSearch = { lang: Lang; period: Period | undefined; sourceIds: number[]; q: string }

const parseSourceIds = (value: string) => {
    const ids = value.split(SOURCE_SEPARATOR).flatMap((id) => parsePositiveInt(id) ?? [])
    return [...new Set(ids)].slice(0, MAX_SOURCE_COUNT)
}

const parseKeyword = (value: string) => Array.from(value.trim()).slice(0, MAX_KEYWORD_LENGTH).join('').trimEnd()

export const parseLang = (value: SearchParams[string]) => {
    const lang = readFirstParam(value)
    return LANG_OPTIONS.find((option) => option.value === lang)?.value ?? DEFAULT_LANG
}

/** Reads the article filters from an address. A wrong value counts as not given, and a repeated name uses its first value. */
export const parseArticleSearch = (searchParams: SearchParams): ArticleSearch => {
    const period = readFirstParam(searchParams.period)

    return {
        lang: parseLang(searchParams.lang),
        period: PERIOD_OPTIONS.find((option) => option.value === period)?.value,
        sourceIds: parseSourceIds(readFirstParam(searchParams.source) ?? ''),
        q: parseKeyword(readFirstParam(searchParams.q) ?? ''),
    }
}

/**
 * Keeps the source ids only when they are exactly one of the selectable groups, in the order of that group.
 * @param groups - options whose value is the joined ids, such as `1,5`
 */
export const resolveSourceIds = (sourceIds: readonly number[], groups: readonly { value: string }[]) => {
    const requestedIds = new Set(sourceIds)
    const groupIds = groups.map(({ value }) => parseSourceIds(value))
    return groupIds.find((ids) => ids.length === requestedIds.size && ids.every((id) => requestedIds.has(id))) ?? []
}

/** Builds an address such as `/article?lang=ja&source=1,5`. Empty filters are left out. */
export const createArticleHref = (path: string, { lang, period, sourceIds = [], q }: Partial<ArticleSearch>) =>
    `${path}${createSearch({ lang, period, source: sourceIds.join(SOURCE_SEPARATOR), q })}`
