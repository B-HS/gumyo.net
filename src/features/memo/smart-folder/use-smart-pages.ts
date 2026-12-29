'use client'

import { useQuery } from '@tanstack/react-query'
import type { MemoFilter } from '@entities/memo/filter/filter.schema'
import { listFilteredPages } from '@entities/memo/page/page-list'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { isListed } from '@entities/memo/page/page-tree'
import { memoFilteredQueryOptions } from '@entities/memo/search/search.query'
import { useMemoCalendar } from '@features/memo/memo-store/use-memo-calendar'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'

export type SmartPages = { pages: readonly MemoPage[]; status: 'ready' | 'loading' | 'failed' }

const NO_FILTER: MemoFilter = { match: 'all', conditions: [] }

/** The memos that fit some conditions. The hub is only asked for conditions that this device cannot check, and never with `isLocalOnly`. `null` asks for nothing. */
export const useSmartPages = (filter: MemoFilter | null, { isLocalOnly = false } = {}): SmartPages => {
    const { pages, connection } = useMemoState()
    const calendar = useMemoCalendar()
    const local = filter === null ? { pages: [], isCertain: true } : listFilteredPages(pages, filter, calendar)
    const { data, isError } = useQuery({
        ...memoFilteredQueryOptions(filter ?? NO_FILTER),
        enabled: !local.isCertain && !isLocalOnly && connection === 'online',
    })

    if (local.isCertain) return { pages: local.pages, status: 'ready' }
    if (data === undefined) return { pages: [], status: isError || connection !== 'online' ? 'failed' : 'loading' }
    return {
        pages: data.flatMap((id) => {
            const page = pages.get(id)
            return page !== undefined && isListed(page) ? [page] : []
        }),
        status: 'ready',
    }
}
