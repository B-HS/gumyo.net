'use client'

import { keepPreviousData, useInfiniteQuery, useQueryClient } from '@tanstack/react-query'
import { type FC, useRef, useState } from 'react'
import { toast } from 'sonner'
import { calendarEventListInfiniteQueryOptions, calendarEventsQueryOptions, getCalendarErrorMessage } from '@entities/hub-calendar/hub-calendar.query'
import { type CalendarEventListItem, type CalendarOccurrence, toOccurrence } from '@entities/hub-calendar/hub-calendar.type'
import { useCalendar } from '@features/calendar/calendar-context/calendar-context'
import { getOccurrenceAnchor } from '@features/calendar/calendar-context/occurrence-anchor'
import { EventSearchResults } from '@features/calendar/event-search/event-search-results'
import { EventSearchSheet } from '@features/calendar/event-search/event-search-sheet'
import { CALENDAR_MESSAGES } from '@shared/calendar/messages/ko'
import { useDebounce } from '@shared/hooks/use-debounce'
import { addDaysToDateOnly } from '@shared/lib/date-only'
import { ListSkeleton } from '@shared/ui/list-skeleton'
import { LoadError } from '@shared/ui/load-error'

const SEARCH_DELAY_MS = 300
const PAGE_SIZE = 20
const PAST_OCCURRENCE_RANGE_DAYS = 366

const { common, search } = CALENDAR_MESSAGES

export const EventSearch: FC = () => {
    const inputRef = useRef<HTMLInputElement>(null)
    const selectedIdRef = useRef<string | null>(null)
    const occurrenceToOpenRef = useRef<CalendarOccurrence | null>(null)
    const [keyword, setKeyword] = useState('')
    const [isFindingOccurrence, setIsFindingOccurrence] = useState(false)

    const { overlay, groups, gridRef, showDate, selectOccurrence, openOverlay, closeOverlay, focusGrid } = useCalendar()
    const queryClient = useQueryClient()
    const isOpen = overlay?.kind === 'search'
    const typedKeyword = keyword.trim()
    const q = useDebounce(typedKeyword, SEARCH_DELAY_MS)
    const { data, error, isPlaceholderData, isFetchingNextPage, isFetchNextPageError, hasNextPage, fetchNextPage, refetch } = useInfiniteQuery({
        ...calendarEventListInfiniteQueryOptions({ q, limit: PAGE_SIZE, sort: 'start', order: 'desc' }),
        enabled: isOpen && q !== '',
        placeholderData: keepPreviousData,
    })
    const isRefreshing = isPlaceholderData || q !== typedKeyword

    const findPastOccurrence = async ({ id, startDate }: CalendarEventListItem) => {
        const range = { startDate, endDate: addDaysToDateOnly(startDate, PAST_OCCURRENCE_RANGE_DAYS - 1) }
        try {
            const occurrences = await queryClient.fetchQuery(calendarEventsQueryOptions(range))
            return occurrences.filter((event) => event.id === id).toSorted((a, b) => a.occurrenceDate.localeCompare(b.occurrenceDate))[0]
        } catch {
            return undefined
        }
    }

    const findOccurrence = async (item: CalendarEventListItem) => {
        if (!item.rrule) return toOccurrence(item, item.startDate)
        if (item.nextOccurrence) return toOccurrence(item, item.nextOccurrence)

        setIsFindingOccurrence(true)
        const occurrence = await findPastOccurrence(item)
        setIsFindingOccurrence(false)
        return occurrence
    }

    const close = () => {
        selectedIdRef.current = null
        closeOverlay()
    }

    const handleSelect = async (item: CalendarEventListItem) => {
        if (selectedIdRef.current !== null) return

        selectedIdRef.current = item.id
        const occurrence = await findOccurrence(item)
        if (selectedIdRef.current !== item.id) return
        if (!occurrence) {
            selectedIdRef.current = null
            toast.error(search.pastOccurrenceNotFound)
            return
        }

        occurrenceToOpenRef.current = occurrence
        showDate(occurrence.startDate)
        selectOccurrence(occurrence)
        close()
    }

    const handleCloseAutoFocus = (event: Event) => {
        const occurrence = occurrenceToOpenRef.current
        occurrenceToOpenRef.current = null
        if (!occurrence || !gridRef.current) return

        event.preventDefault()
        focusGrid()
        openOverlay({ kind: 'detail', event: occurrence, anchor: getOccurrenceAnchor(gridRef.current, occurrence), shouldTakeFocus: true })
    }

    const handleLoadMore = async () => {
        if (!isRefreshing) await fetchNextPage()
    }

    const getListEndStatus = () => {
        if (isFetchingNextPage) return 'loading'
        return isFetchNextPageError ? 'error' : 'idle'
    }

    const renderResults = () => {
        if (typedKeyword === '') return null
        if (data)
            return (
                <EventSearchResults
                    items={data.pages.flatMap((page) => page.data)}
                    groups={groups}
                    isRefreshing={isRefreshing || isFindingOccurrence}
                    status={getListEndStatus()}
                    hasMore={hasNextPage}
                    onSelect={handleSelect}
                    onLoadMore={handleLoadMore}
                />
            )
        if (error)
            return (
                <LoadError
                    title={common.dataLoadError}
                    description={getCalendarErrorMessage(error)}
                    retryLabel={common.retry}
                    nextFocusRef={inputRef}
                    onRetry={() => refetch()}
                />
            )
        return <ListSkeleton label={common.loading} variant='double' hasLeading />
    }

    return (
        <EventSearchSheet
            isOpen={isOpen}
            keyword={keyword}
            inputRef={inputRef}
            onKeywordChange={setKeyword}
            onClose={close}
            onCloseAutoFocus={handleCloseAutoFocus}>
            {renderResults()}
        </EventSearchSheet>
    )
}
