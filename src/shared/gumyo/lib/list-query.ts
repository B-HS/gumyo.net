import { z } from 'zod'
import { isDateOnly } from '@shared/lib/date-only'
import { parsePageParam } from '@shared/lib/pagination'
import { createSearch, readFirstParam } from '@shared/lib/search-params'

export type ListQuery = Readonly<Record<string, string | number | boolean | undefined>>

/** Public path of a list and the conditions that its address holds now. */
export type ListAddress = { pathname: string; query: ListQuery }

type SearchParamsInput = string | URLSearchParams | Readonly<Record<string, string | string[] | undefined>>

export const SORT_ORDERS = ['asc', 'desc'] as const

export type SortOrder = (typeof SORT_ORDERS)[number]

const FIRST_PAGE = 1
const FIRST_PAGE_SEARCH = `page=${FIRST_PAGE}`
const LIST_PARAM = 'list'
const LEADING_QUESTION_MARK = /^\?/
const UNCONDITIONAL_NAMES = ['view', 'page', 'sort', 'order']

export const textParam = z.string().trim().min(1).optional().catch(undefined)

export const pageParam = z
    .string()
    .transform((value) => parsePageParam(value))
    .pipe(z.number())
    .catch(FIRST_PAGE)

export const booleanParam = z
    .enum(['true', 'false'])
    .transform((value) => value === 'true')
    .optional()
    .catch(undefined)

export const dateParam = z.string().refine(isDateOnly).optional().catch(undefined)

export const createEnumParam = <const Values extends readonly [string, ...string[]]>(values: Values) => z.enum(values).optional().catch(undefined)

const toRecord = (searchParams: SearchParamsInput) => {
    if (typeof searchParams !== 'string' && !(searchParams instanceof URLSearchParams))
        return Object.fromEntries(Object.entries(searchParams).map(([name, value]) => [name, readFirstParam(value)]))

    const entries = [...new URLSearchParams(searchParams)]
    return Object.fromEntries(entries.toReversed())
}

/**
 * Reads the conditions of a list from its address. A malformed value counts as a missing one, and the first of repeated names is used.
 * @param schema - object of the params in this file, named like the parameters of the hub
 */
export const parseListQuery = <Schema extends z.ZodType>(schema: Schema, searchParams: SearchParamsInput) => schema.parse(toRecord(searchParams))

const toSearchValues = (query: ListQuery) =>
    Object.fromEntries(
        Object.entries(query).map(([name, value]) => [name, name === 'page' && value === FIRST_PAGE ? undefined : value?.toString()] as const),
    )

/** Query string of the list as it is shown now, page included. Empty for a first page without conditions. */
export const createListSearch = (query: ListQuery) => createSearch(toSearchValues(query))

/** Address of the list after a change. It starts again at the first page unless the change names one. */
export const createListHref = (pathname: string, query: ListQuery, changes: ListQuery) =>
    `${pathname}${createListSearch({ ...query, page: undefined, ...changes })}`

/** Whether anything narrows the list. The view, the page and the order do not. */
export const hasListConditions = (query: ListQuery) =>
    Object.entries(query).some(([name, value]) => value !== undefined && value !== '' && !UNCONDITIONAL_NAMES.includes(name))

/** Address of the list without its conditions. The view and the order stay. */
export const createResetHref = ({ pathname, query }: ListAddress) =>
    createListHref(pathname, { view: query.view, sort: query.sort, order: query.order }, {})

/**
 * Address of a detail screen that knows the list it was opened from.
 * @param listSearch - query string from `createListSearch`. An empty one becomes the first page, which still tells that the user came from the list
 */
export const createDetailHref = (detailPath: string, listSearch: string) =>
    `${detailPath}${createSearch({ [LIST_PARAM]: listSearch.replace(LEADING_QUESTION_MARK, '') || FIRST_PAGE_SEARCH })}`
