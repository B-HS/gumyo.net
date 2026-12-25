import { mock } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { render } from '@testing-library/react'
import { createRef, type ReactElement } from 'react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import type { CalendarGroup, CalendarOccurrence } from '@entities/hub-calendar/hub-calendar.type'
import { CalendarContext, type CalendarContextValue } from '@features/calendar/calendar-context/calendar-context'
import { computeWeekRows, getMonthGridDates } from '@features/calendar/month-grid/month-grid'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'

export const TODAY = '2026-12-25'

export const VISIBLE_GROUP: CalendarGroup = { id: 'work', name: '업무', color: 'bg-blue-500', sortOrder: 0, isVisible: true, eventCount: 2 }
export const HIDDEN_GROUP: CalendarGroup = { id: 'home', name: '집안일', color: 'bg-green-500', sortOrder: 1, isVisible: false, eventCount: 1 }

/** Makes an occurrence. Pass `rrule` for one of a recurring event. */
export const createOccurrence = (changes: Partial<CalendarOccurrence> = {}): CalendarOccurrence => {
    const { id = 'meeting', startDate = TODAY } = changes
    return {
        id,
        title: '회의',
        description: undefined,
        location: undefined,
        startDate,
        endDate: startDate,
        startTime: '10:00',
        endTime: '11:00',
        isAllDay: false,
        groupId: VISIBLE_GROUP.id,
        status: 'confirmed',
        color: undefined,
        rrule: undefined,
        occurrenceId: `${id}:${startDate}`,
        occurrenceDate: startDate,
        ...changes,
    }
}

export const SINGLE_EVENT = createOccurrence()
export const RECURRING_EVENT = createOccurrence({
    id: 'standup',
    title: '주간 회의',
    startDate: '2026-12-16',
    rrule: { freq: 'WEEKLY', interval: 1, byDay: ['WE'] },
})

const save = () => mock(async () => true)

/** Fills the calendar context with two events, two groups and actions that only record their calls. `weekRows` follows `gridMonth` and `visibleEvents`. */
export const createCalendarValue = (changes: Partial<CalendarContextValue> = {}): CalendarContextValue => {
    const { month = '2026-12-01', visibleEvents = [SINGLE_EVENT, RECURRING_EVENT] } = changes
    const { gridMonth = month } = changes
    return {
        today: TODAY,
        month,
        gridMonth,
        selectedDate: null,
        selectedOccurrenceId: null,
        groups: [VISIBLE_GROUP, HIDDEN_GROUP],
        visibleEvents,
        weekRows: computeWeekRows(getMonthGridDates(gridMonth), visibleEvents),
        isRefreshing: false,
        loadError: null,
        overlay: null,
        scopeRequest: null,
        gridRef: createRef<HTMLDivElement>(),
        retry: mock(),
        showMonth: mock(),
        showDate: mock(),
        showToday: mock(),
        selectDate: mock(),
        selectOccurrence: mock(),
        openOverlay: mock(),
        closeOverlay: mock(),
        createEvent: save(),
        changeEvent: save(),
        removeEvent: save(),
        answerScope: save(),
        createGroup: save(),
        changeGroup: save(),
        removeGroup: save(),
        focusGrid: mock(),
        ...changes,
    }
}

/**
 * Draws a part of the calendar inside its context. The actions change nothing, so call `update` with the next state, for example `{ overlay: null }`.
 * The changes of `update` are added to the earlier ones.
 */
export const renderWithCalendar = (ui: ReactElement, changes: Partial<CalendarContextValue> = {}) => {
    const calendar = createCalendarValue(changes)
    let current = calendar

    const wrap = () => (
        <TooltipProvider>
            <CalendarContext value={current}>{ui}</CalendarContext>
        </TooltipProvider>
    )
    const view = render(wrap(), { wrapper: createQueryWrapper(new QueryClient()) })

    return {
        ...view,
        calendar,
        update: (nextChanges: Partial<CalendarContextValue>) => {
            const { month, gridMonth, visibleEvents } = { ...current, gridMonth: nextChanges.month ?? current.gridMonth, ...nextChanges }
            const weekRows = computeWeekRows(getMonthGridDates(gridMonth), visibleEvents)
            current = { ...current, month, gridMonth, weekRows, ...nextChanges }
            view.rerender(wrap())
        },
    }
}
