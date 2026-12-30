'use client'

import { hashKey, useQuery, useQueryClient } from '@tanstack/react-query'
import { type FC, type PropsWithChildren, useEffect, useEffectEvent, useRef, useState } from 'react'
import {
    calendarEventsQueryOptions,
    useCalendarGroups,
    useCreateEvent,
    useCreateGroup,
    useDeleteEvent,
    useDeleteGroup,
    useUpdateEvent,
    useUpdateGroup,
} from '@entities/hub-calendar/hub-calendar.query'
import type { CalendarEventChanges, CalendarOccurrence } from '@entities/hub-calendar/hub-calendar.type'
import type { OccurrenceTarget, RecurrenceScope } from '@entities/hub-calendar/hub-calendar.validate'
import { CalendarContext, type CalendarContextValue } from '@features/calendar/calendar-context/calendar-context'
import type { CalendarOverlay, ScopeRequest } from '@features/calendar/calendar-context/calendar-overlay.type'
import { computeWeekRows, getMonthGridDates, getMonthGridRange } from '@features/calendar/month-grid/month-grid'
import { ApiError } from '@shared/api/api-error'
import { useToday } from '@shared/hooks/use-today'
import { getMonthStart } from '@shared/lib/date-only'
import { QUERY_KEY } from '@shared/query/query-key'
import { useLeaveWhenSignedOut } from '@widgets/calendar/calendar-provider/use-leave-when-signed-out'

type CalendarProviderProps = PropsWithChildren<{ today: string }>
type PendingScope = { request: ScopeRequest; settle: (isSaved: boolean) => void }

const SESSION_QUERY_HASH = hashKey(QUERY_KEY.AUTH.SESSION)

const isSaved = async (request: Promise<unknown>) => {
    try {
        await request
        return true
    } catch {
        return false
    }
}

const isGroupOnly = (changes: CalendarEventChanges) => Object.keys(changes).every((field) => field === 'groupId')

export const CalendarProvider: FC<CalendarProviderProps> = ({ today: serverToday, children }) => {
    const gridRef = useRef<HTMLDivElement>(null)
    const [month, setMonth] = useState(() => getMonthStart(serverToday))
    const [gridMonth, setGridMonth] = useState(month)
    const [selectedDate, setSelectedDate] = useState<string | null>(serverToday)
    const [chosenOccurrenceId, setChosenOccurrenceId] = useState<string | null>(null)
    const [overlay, setOverlay] = useState<CalendarOverlay | null>(null)
    const [pendingScope, setPendingScope] = useState<PendingScope | null>(null)

    const today = useToday() ?? serverToday
    const queryClient = useQueryClient()
    const leaveWhenSignedOut = useLeaveWhenSignedOut()
    const eventsQuery = useQuery(calendarEventsQueryOptions(getMonthGridRange(month)))
    const { data: gridEvents = [] } = useQuery({ ...calendarEventsQueryOptions(getMonthGridRange(gridMonth)), enabled: false })
    const { data: groups = [] } = useCalendarGroups()
    const { mutateAsync: requestCreateEvent } = useCreateEvent()
    const { mutateAsync: requestUpdateEvent } = useUpdateEvent()
    const { mutateAsync: requestDeleteEvent } = useDeleteEvent()
    const { mutateAsync: requestCreateGroup } = useCreateGroup()
    const { mutateAsync: requestUpdateGroup } = useUpdateGroup()
    const { mutateAsync: requestDeleteGroup } = useDeleteGroup()

    const hasMonthData = eventsQuery.data !== undefined
    if (hasMonthData && gridMonth !== month) setGridMonth(month)

    const hiddenGroupIds = new Set(groups.filter(({ isVisible }) => !isVisible).map(({ id }) => id))
    const visibleEvents = gridEvents.filter(({ groupId }) => groupId === null || !hiddenGroupIds.has(groupId))
    const weekRows = computeWeekRows(getMonthGridDates(gridMonth), visibleEvents)
    const isChosenVisible = visibleEvents.some(({ occurrenceId }) => occurrenceId === chosenOccurrenceId)

    const moveToMonth = (nextMonth: string) => {
        if (nextMonth === month) return
        setMonth(nextMonth)
        setChosenOccurrenceId(null)
    }

    const showMonth = (offset: number) => {
        moveToMonth(getMonthStart(month, offset))
        setSelectedDate(null)
    }

    const showDate = (date: string) => {
        moveToMonth(getMonthStart(date))
        setSelectedDate(date)
    }

    const sendUpdate = (event: CalendarOccurrence, changes: CalendarEventChanges, target?: OccurrenceTarget) =>
        isSaved(requestUpdateEvent({ id: event.id, changes, target }))

    const sendDelete = (event: CalendarOccurrence, target?: OccurrenceTarget) => isSaved(requestDeleteEvent({ id: event.id, target }))

    const askScope = (request: ScopeRequest) => {
        pendingScope?.settle(false)
        return new Promise<boolean>((settle) => setPendingScope({ request, settle }))
    }

    const changeEvent = async (event: CalendarOccurrence, changes: CalendarEventChanges) => {
        if (Object.keys(changes).length === 0) return true
        if (event.rrule === undefined || isGroupOnly(changes)) return sendUpdate(event, changes)
        return askScope({ event, action: { type: 'update', changes } })
    }

    const removeEvent = async (event: CalendarOccurrence) =>
        event.rrule === undefined ? sendDelete(event) : askScope({ event, action: { type: 'delete' } })

    const answerScope = async (scope: RecurrenceScope | null) => {
        if (pendingScope === null) return false

        const { request, settle } = pendingScope
        const { event, action } = request
        const close = (hasSaved: boolean) => {
            settle(hasSaved)
            setPendingScope((current) => (current === pendingScope ? null : current))
            return hasSaved
        }
        if (scope === null) return close(false)

        const target = { scope, occurrenceDate: event.occurrenceDate }
        const hasSaved = action.type === 'update' ? await sendUpdate(event, action.changes, target) : await sendDelete(event, target)
        return hasSaved ? close(true) : false
    }

    const value: CalendarContextValue = {
        today,
        month,
        gridMonth,
        selectedDate,
        selectedOccurrenceId: isChosenVisible ? chosenOccurrenceId : null,
        groups,
        visibleEvents,
        weekRows,
        isRefreshing: eventsQuery.isPending,
        loadError: hasMonthData ? null : eventsQuery.error,
        overlay,
        scopeRequest: pendingScope?.request ?? null,
        gridRef,
        retry: () => void eventsQuery.refetch(),
        showMonth,
        showDate,
        showToday: () => showDate(today),
        selectDate: setSelectedDate,
        selectOccurrence: (event) => setChosenOccurrenceId(event?.occurrenceId ?? null),
        openOverlay: setOverlay,
        closeOverlay: () => setOverlay(null),
        createEvent: (values) => isSaved(requestCreateEvent(values)),
        changeEvent,
        removeEvent,
        answerScope,
        createGroup: (values) => isSaved(requestCreateGroup(values)),
        changeGroup: (id, changes) => isSaved(requestUpdateGroup({ id, changes })),
        removeGroup: (id, moveTo) => isSaved(requestDeleteGroup({ id, moveTo })),
        focusGrid: () => gridRef.current?.focus({ preventScroll: true }),
    }

    const handleRequestError = useEffectEvent((error: unknown) => leaveWhenSignedOut(error))

    useEffect(() => {
        const stopWatching = [
            queryClient.getQueryCache().subscribe((event) => {
                if (event.type !== 'updated') return
                const { action, query } = event
                if (action.type === 'error') handleRequestError(action.error)
                if (query.queryHash === SESSION_QUERY_HASH && action.type === 'success' && !action.manual && action.data === null)
                    handleRequestError(new ApiError('UNAUTHORIZED'))
            }),
            queryClient.getMutationCache().subscribe((event) => {
                if (event.type === 'updated' && event.action.type === 'error') handleRequestError(event.action.error)
            }),
        ]
        return () => stopWatching.forEach((stop) => stop())
    }, [queryClient])

    return <CalendarContext value={value}>{children}</CalendarContext>
}
