'use client'

import { useSearchParams } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import {
    createTableFilterSearch,
    DEFAULT_TABLE_FILTER,
    orderLevelRange,
    readTableFilter,
    type TableFilterState,
} from '@widgets/rbms/table/table-snapshot-filter'

const SEARCH_COMMIT_DELAY_MS = 250

const changeAddress = (filter: TableFilterState, method: 'pushState' | 'replaceState') => {
    const { pathname, hash } = window.location
    window.history[method](null, '', `${pathname}${createTableFilterSearch(filter)}${hash}`)
}

/**
 * Keeps the filter of a table in the address, so that it can be shared and the back button undoes a choice. The `#` of the address stays.
 * What is typed counts at once and reaches the address after a short wait, without an entry of its own in the history.
 */
export const useTableFilter = (levels: readonly string[]) => {
    const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

    const [typedText, setTypedText] = useState<string | null>(null)

    const searchParams = useSearchParams()
    const filter = readTableFilter(searchParams, levels)
    const searchText = typedText ?? filter.query

    const cancelTimer = () => {
        if (timerRef.current !== null) clearTimeout(timerRef.current)
        timerRef.current = null
    }

    const changeFilter = (changes: Partial<TableFilterState>) => {
        cancelTimer()
        changeAddress({ ...filter, query: searchText, ...changes }, 'pushState')
    }

    const changeLevelRange = (changes: Partial<Pick<TableFilterState, 'from' | 'to'>>) =>
        changeFilter(orderLevelRange({ from: filter.from, to: filter.to, ...changes }, levels))

    const changeSearchText = (query: string) => {
        setTypedText(query)
        cancelTimer()
        timerRef.current = setTimeout(() => {
            timerRef.current = null
            changeAddress({ ...readTableFilter(new URLSearchParams(window.location.search), levels), query }, 'replaceState')
        }, SEARCH_COMMIT_DELAY_MS)
    }

    const resetFilter = () => {
        setTypedText(DEFAULT_TABLE_FILTER.query)
        changeFilter(DEFAULT_TABLE_FILTER)
    }

    useEffect(() => {
        const handleHistoryMove = () => {
            if (timerRef.current === null) setTypedText(null)
        }
        window.addEventListener('popstate', handleHistoryMove)

        return () => {
            window.removeEventListener('popstate', handleHistoryMove)
            if (timerRef.current !== null) clearTimeout(timerRef.current)
        }
    }, [])

    return { filter, search: searchParams.toString(), searchText, changeFilter, changeLevelRange, changeSearchText, resetFilter }
}
