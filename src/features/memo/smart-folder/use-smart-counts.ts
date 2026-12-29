'use client'

import { useQueries } from '@tanstack/react-query'
import { listFilteredPages } from '@entities/memo/page/page-list'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { memoFilteredQueryOptions } from '@entities/memo/search/search.query'
import { useMemoCalendar } from '@features/memo/memo-store/use-memo-calendar'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'

/** How many memos are in smart folders. Where only the hub knows, it is the number of the last visit and none before that, so that a sidebar asks for nothing. */
export const useSmartCounts = (folders: readonly MemoPage[]): readonly (number | undefined)[] => {
    const { pages } = useMemoState()
    const calendar = useMemoCalendar()
    const filters = folders.map(({ filter }) => filter ?? { match: 'all' as const, conditions: [] })
    const visited = useQueries({ queries: filters.map((filter) => ({ ...memoFilteredQueryOptions(filter), enabled: false })) })

    return filters.map((filter, index) => {
        const local = listFilteredPages(pages, filter, calendar)
        return local.isCertain ? local.pages.length : visited[index]?.data?.length
    })
}
