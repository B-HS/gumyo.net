'use client'

import { useQuery } from '@tanstack/react-query'
import { getEvent } from '@entities/hub-calendar/hub-calendar.api'
import { toOccurrence } from '@entities/hub-calendar/hub-calendar.type'
import { getCalendarRange } from '@features/memo/calendar/calendar-range'
import { useCalendarUse } from '@features/memo/calendar/use-calendar-use'
import { useEvents } from '@features/memo/calendar/use-calendar-items'
import { useMemoCalendar } from '@features/memo/memo-store/use-memo-calendar'
import type { MemoEventPlace } from '@shared/memo/lib/memo-route'
import { MEMO_QUERY_KEY } from '@shared/memo/query/query-key'

/** One time that an event happens. The month around it mostly has it, and otherwise the hub is asked for it, as for one that lasts for months. */
export const useEvent = ({ uid, date }: MemoEventPlace) => {
    const { weekStartsOn } = useMemoCalendar()
    const { isOn, isPending } = useCalendarUse()
    const events = useEvents(getCalendarRange(date, weekStartsOn))

    const found = events.data?.find((event) => event.id === uid && event.occurrenceDate === date)
    const isMissing = isOn && found === undefined && !events.isPending && !events.isPlaceholderData
    const { data: stored, isLoading } = useQuery({
        queryKey: MEMO_QUERY_KEY.EVENT(uid),
        queryFn: () => getEvent(uid),
        enabled: isMissing,
        retry: false,
    })
    /** One that repeats is not there on a day that the month does not have. */
    const single = stored === undefined || stored.rrule !== undefined || stored.startDate !== date ? null : toOccurrence(stored, date)

    return {
        event: found ?? single,
        isLoading: isPending || (isOn && events.isPending) || events.isPlaceholderData || isLoading,
    }
}
