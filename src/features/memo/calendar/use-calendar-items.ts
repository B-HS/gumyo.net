'use client'

import { useQuery } from '@tanstack/react-query'
import { getEvents, getGroups } from '@entities/hub-calendar/hub-calendar.api'
import type { CalendarOccurrence } from '@entities/hub-calendar/hub-calendar.type'
import { type CalendarItem, isOnDay, listReminderItems, listRowItems, toEventItem } from '@entities/memo/calendar/calendar-items'
import { findKeptEvents, keepEvents } from '@entities/memo/calendar/stored-calendar'
import type { DayBar } from '@entities/memo/database/row-bars'
import { schedulesQueryOptions } from '@entities/memo/notification/notification.query'
import { useCalendarUse } from '@features/memo/calendar/use-calendar-use'
import { useMemoState, useMemoStore } from '@features/memo/memo-store/use-memo-store'
import { getTodayDateOnly } from '@shared/lib/date-only'
import { MEMO_QUERY_KEY } from '@shared/memo/query/query-key'

const STALE_MS = 60_000

/** What a calendar shares with the one of the other apps. Without a connection it is what this device has last seen. */
const OFFLINE_READING = { networkMode: 'always', refetchOnReconnect: 'always', staleTime: STALE_MS, retry: false } as const

/** The groups of the calendar with their colors. */
export const useEventGroups = () => {
    const { calendar } = useMemoStore()
    const { isOn } = useCalendarUse()

    const { data = [] } = useQuery({
        queryKey: MEMO_QUERY_KEY.EVENT_GROUPS,
        queryFn: async () => {
            try {
                const groups = await getGroups()
                await calendar.update((kept) => ({ ...kept, groups }))
                return groups
            } catch (error) {
                const kept = await calendar.read()
                if (kept === null) throw error
                return kept.groups
            }
        },
        enabled: isOn,
        ...OFFLINE_READING,
    })
    return data
}

/** The events of some days. */
export const useEvents = ({ from: startDate, to: endDate }: DayBar) => {
    const { calendar } = useMemoStore()
    const { isOn } = useCalendarUse()

    return useQuery({
        queryKey: MEMO_QUERY_KEY.EVENTS_OF(startDate, endDate),
        queryFn: async (): Promise<readonly CalendarOccurrence[]> => {
            try {
                const events = await getEvents({ startDate, endDate })
                await calendar.update((kept) => keepEvents(kept, { startDate, endDate, events }))
                return events
            } catch (error) {
                const kept = await calendar.read()
                const events = kept === null ? null : findKeptEvents(kept, startDate, endDate)
                if (events === null) throw error
                return events
            }
        },
        enabled: isOn,
        placeholderData: (former) => former,
        ...OFFLINE_READING,
    })
}

/** The events, the dates of the rows and the reminders of some days, by the clocks of the calendar. Events of hidden groups are left out. */
export const useCalendarItems = (range: DayBar) => {
    const { pages, sources, views, status } = useMemoState()
    const { state, isOn, timeZone } = useCalendarUse()
    const groups = useEventGroups()
    const events = useEvents(range)
    const { data: schedules = [] } = useQuery({ ...schedulesQueryOptions(), staleTime: STALE_MS })

    const hidden = new Set(groups.filter(({ isVisible }) => !isVisible).map(({ id }) => id))
    const rows = listRowItems(pages, sources, views, timeZone)
    const items: readonly CalendarItem[] = [
        ...(isOn ? (events.data ?? []).filter(({ groupId }) => groupId === null || !hidden.has(groupId)).map(toEventItem) : []),
        ...rows,
        ...listReminderItems(schedules, pages, rows, timeZone),
    ].filter((item) => item.from <= range.to && item.to >= range.from)

    return {
        items,
        state,
        timeZone,
        today: getTodayDateOnly(timeZone),
        isLoading: status === 'loading' || (isOn && events.isPending),
        isFailed: isOn && events.isError && events.data === undefined,
        retry: () => void events.refetch(),
        countOn: (day: string) => items.filter((item) => isOnDay(item, day)).length,
    }
}
