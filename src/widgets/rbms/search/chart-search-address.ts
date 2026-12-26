import { CHART_SEARCH_SORTS, type ChartSearchParams, type ChartSearchSort } from '@entities/rbms/chart/chart.schema'
import { parsePageParam } from '@shared/lib/pagination'
import { createSearch, readFirstParam } from '@shared/lib/search-params'
import { SEARCH_PATH } from '@shared/rbms/constants/route'

export const CHART_KEYWORD_MAX_LENGTH = 255
export const COLUMNS_PARAM = 'cols'
export const OPTIONAL_COLUMNS = ['mode', 'level', 'notes', 'bpm', 'md5'] as const
export const DEFAULT_CHART_SORT = CHART_SEARCH_SORTS[0] satisfies ChartSearchSort

export type OptionalColumn = (typeof OPTIONAL_COLUMNS)[number]

const FIRST_PAGE = 1
const PAGE_SIZE = 20
const MODE_MAX_LENGTH = 16
const LEVEL_PATTERN = /^\d+$/
const DEFAULT_COLUMNS: readonly OptionalColumn[] = ['mode', 'level', 'notes', 'bpm']

export const parseLevel = (value: string) => {
    const level = LEVEL_PATTERN.test(value) ? Number(value) : Number.NaN
    return Number.isSafeInteger(level) ? level : undefined
}

/** Reads the conditions of the search from its address. A value that the server would refuse is left out. */
export const parseChartSearch = (values: Record<string, string | string[] | undefined>): ChartSearchParams => {
    const readText = (name: string) => readFirstParam(values[name])?.trim() ?? ''
    const mode = readText('mode')
    const sort = readText('sort')

    return {
        q: readText('q').slice(0, CHART_KEYWORD_MAX_LENGTH).toWellFormed() || undefined,
        mode: mode === '' || mode.length > MODE_MAX_LENGTH ? undefined : mode,
        level: parseLevel(readText('level')),
        sort: CHART_SEARCH_SORTS.find((known) => known === sort) ?? DEFAULT_CHART_SORT,
        page: parsePageParam(values.page) ?? FIRST_PAGE,
        limit: PAGE_SIZE,
    }
}

/** Reads which columns are shown. Without a value the default ones are. */
export const readColumns = (value: string | null) => {
    if (value === null) return DEFAULT_COLUMNS

    const names = value.split(',')
    return OPTIONAL_COLUMNS.filter((column) => names.includes(column))
}

/** Writes the columns for the address in the order of the table. The default ones leave the address without them. */
export const writeColumns = (columns: readonly string[]) => {
    const value = OPTIONAL_COLUMNS.filter((column) => columns.includes(column)).join(',')
    return value === DEFAULT_COLUMNS.join(',') ? null : value
}

export const createChartSearchHref = ({ q, mode, level, sort, page }: Omit<ChartSearchParams, 'limit'>, columns: readonly string[]) =>
    `${SEARCH_PATH}${createSearch({
        q,
        mode,
        level,
        sort: sort === DEFAULT_CHART_SORT ? null : sort,
        page: page === FIRST_PAGE ? null : page,
        [COLUMNS_PARAM]: writeColumns(columns),
    })}`
