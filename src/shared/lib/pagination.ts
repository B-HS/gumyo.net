import { clamp } from '@shared/lib/math'
import { parsePositiveInt } from '@shared/lib/parse-positive-int'
import { readFirstParam } from '@shared/lib/search-params'

const FIRST_PAGE = 1
const SIBLING_PAGE_COUNT = 1
const SINGLE_HIDDEN_PAGE_GAP = 2

type PaginationItem = { kind: 'page'; page: number } | { kind: 'ellipsis'; key: string }

export const createPagination = ({ page, limit, total }: { page: number; limit: number; total: number }) => ({
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit),
})

export const clampPage = (page: number, totalPages: number) =>
    Number.isFinite(page) ? clamp(Math.trunc(page), FIRST_PAGE, Math.max(totalPages, FIRST_PAGE)) : FIRST_PAGE

export const getPageOffset = (page: number, limit: number) => (page - FIRST_PAGE) * limit

/**
 * Reads a page number from a query value. A missing value is the first page.
 * @returns the page, or `null` when the value is malformed or greater than `max`
 */
export const parsePageParam = (value: string | string[] | null | undefined, max = Number.MAX_SAFE_INTEGER) => {
    const firstValue = readFirstParam(value ?? undefined)
    if (firstValue === undefined) return FIRST_PAGE

    const page = parsePositiveInt(firstValue)
    return page !== null && page <= max ? page : null
}

const toPageItem = (page: number): PaginationItem => ({ kind: 'page', page })

const toEllipsisItem = (nextPage: number): PaginationItem => ({ kind: 'ellipsis', key: `before-${nextPage}` })

/** Lists the first and last page, the pages around the current one, and an ellipsis for every skipped range longer than one page. */
export const getPaginationItems = (page: number, totalPages: number) => {
    if (totalPages < FIRST_PAGE) return []

    const currentPage = clampPage(page, totalPages)
    const windowStart = Math.max(currentPage - SIBLING_PAGE_COUNT, FIRST_PAGE)
    const windowEnd = Math.min(currentPage + SIBLING_PAGE_COUNT, totalPages)
    const windowPages = Array.from({ length: windowEnd - windowStart + 1 }, (_, index) => windowStart + index)
    const visiblePages = [...new Set([FIRST_PAGE, ...windowPages, totalPages])]

    return visiblePages.flatMap((visiblePage, index) => {
        const gap = index === 0 ? 1 : visiblePage - visiblePages[index - 1]

        if (gap === SINGLE_HIDDEN_PAGE_GAP) return [toPageItem(visiblePage - 1), toPageItem(visiblePage)]
        if (gap > SINGLE_HIDDEN_PAGE_GAP) return [toEllipsisItem(visiblePage), toPageItem(visiblePage)]

        return [toPageItem(visiblePage)]
    })
}
