import { queryOptions } from '@tanstack/react-query'
import { buildCalendarContextText, getCalendarContextRanges } from '@entities/calendar/ai-context'
import { type CalendarEventListQuery, getEventList, getEvents, getGroups } from '@entities/hub-calendar/hub-calendar.api'
import { QUERY_KEY } from '@shared/query/query-key'

const PAGE_SIZE = 500
const FIRST_PAGE = 1

const getAllEvents = async (period: Pick<CalendarEventListQuery, 'from' | 'to'>) => {
    const readPage = (page: number) => getEventList({ ...period, sort: 'start', order: 'asc', limit: PAGE_SIZE, page })
    const { data, pagination } = await readPage(FIRST_PAGE)
    const laterPages = Array.from({ length: Math.max(pagination.totalPages - FIRST_PAGE, 0) }, (_, index) => FIRST_PAGE + 1 + index)
    const later = await Promise.all(laterPages.map(readPage))

    return [...data, ...later.flatMap((page) => page.data)]
}

/**
 * Reads the calendar text for one question to the AI. Read it with `fetchQuery` when the question is sent: every read asks the hub again.
 * One failed part fails the whole read, so the AI never answers from half a calendar.
 */
export const calendarAiContextQueryOptions = (today: string) =>
    queryOptions({
        queryKey: [...QUERY_KEY.HUB_CALENDAR.SOURCE_EVENTS.ALL, 'ai-context', today],
        queryFn: async () => {
            const ranges = getCalendarContextRanges(today)
            const [events, occurrences, groups] = await Promise.all([getAllEvents(ranges.events), getEvents(ranges.occurrences), getGroups()])
            return buildCalendarContextText({ events, occurrences, groups, today })
        },
        staleTime: 0,
        networkMode: 'always',
    })
