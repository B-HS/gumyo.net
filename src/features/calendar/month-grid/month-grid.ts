import type { CalendarOccurrence } from '@entities/hub-calendar/hub-calendar.type'
import {
    DAYS_IN_WEEK,
    EVENT_GAP_PX,
    EVENT_HEIGHT_PX,
    MAX_VISIBLE_LANES,
    MIN_WEEK_HEIGHT_PX,
    WEEK_HEADER_HEIGHT_PX,
    WEEKS_IN_GRID,
} from '@features/calendar/month-grid/month-grid.constant'
import type { EventLayout, WeekRow, WeekSegment } from '@features/calendar/month-grid/month-grid.type'
import { addDaysToDateOnly, countDaysBetweenDateOnly } from '@shared/lib/date-only'

type DatePeriod = Pick<CalendarOccurrence, 'startDate' | 'endDate'>

const DATE_ONLY_LENGTH = 10
const MORE_BUTTON_LANE = MAX_VISIBLE_LANES - 1
const TITLE_LOCALE = 'ko'

/** Moves by whole months and returns the first day of that month. */
export const addMonths = (month: string, count: number) => {
    const date = new Date(`${month}T00:00:00Z`)
    date.setUTCMonth(date.getUTCMonth() + count, 1)
    return date.toISOString().slice(0, DATE_ONLY_LENGTH)
}

/** Lists the 42 days of the grid. Weeks begin on Sunday. */
export const getMonthGridDates = (month: string) => {
    const firstDate = addMonths(month, 0)
    const gridStart = addDaysToDateOnly(firstDate, -new Date(`${firstDate}T00:00:00Z`).getUTCDay())
    return Array.from({ length: WEEKS_IN_GRID * DAYS_IN_WEEK }, (_, index) => addDaysToDateOnly(gridStart, index))
}

export const getMonthGridRange = (month: string) => {
    const dates = getMonthGridDates(month)
    return { startDate: dates[0], endDate: dates[dates.length - 1] }
}

/** Finds the columns that a period covers in one week, or `null` when it does not touch the week. */
export const getWeekSegment = (weekDates: readonly string[], { startDate, endDate }: DatePeriod): WeekSegment | null => {
    const lastCol = weekDates.length - 1
    const startOffset = countDaysBetweenDateOnly(weekDates[0], startDate)
    const endOffset = countDaysBetweenDateOnly(weekDates[0], endDate)
    if (endOffset < 0 || startOffset > lastCol) return null

    const startCol = Math.max(0, startOffset)
    return { startCol, span: Math.min(lastCol, endOffset) - startCol + 1, isStart: startOffset >= 0, isEnd: endOffset <= lastCol }
}

const compareEvents = (a: CalendarOccurrence, b: CalendarOccurrence) =>
    a.startDate.localeCompare(b.startDate) ||
    b.endDate.localeCompare(a.endDate) ||
    Number(b.isAllDay) - Number(a.isAllDay) ||
    (a.startTime ?? '').localeCompare(b.startTime ?? '') ||
    a.title.localeCompare(b.title, TITLE_LOCALE)

const coversCol = ({ startCol, span }: WeekSegment, col: number) => col >= startCol && col < startCol + span

const isOverlapping = (a: WeekSegment, b: WeekSegment) => a.startCol < b.startCol + b.span && b.startCol < a.startCol + a.span

const findFreeLane = (placed: readonly EventLayout[], segment: WeekSegment) => {
    const takenLanes = new Set(placed.filter((layout) => isOverlapping(layout, segment)).map(({ lane }) => lane))
    return Array.from({ length: placed.length + 1 }, (_, lane) => lane).find((lane) => !takenLanes.has(lane)) ?? placed.length
}

const computeWeekRow = (dates: readonly string[], sortedEvents: readonly CalendarOccurrence[]): WeekRow => {
    const placed = sortedEvents.reduce<readonly EventLayout[]>((layouts, event) => {
        const segment = getWeekSegment(dates, event)
        return segment ? [...layouts, { ...segment, event, lane: findFreeLane(layouts, segment) }] : layouts
    }, [])
    const isCrowdedCol = dates.map((_, col) => placed.some((layout) => layout.lane > MORE_BUTTON_LANE && coversCol(layout, col)))
    const isShown = (layout: EventLayout) =>
        layout.lane < MORE_BUTTON_LANE ||
        (layout.lane === MORE_BUTTON_LANE && !isCrowdedCol.some((isCrowded, col) => isCrowded && coversCol(layout, col)))

    const layouts = placed.filter(isShown)
    const hidden = placed.filter((layout) => !isShown(layout))
    const laneCount = hidden.length > 0 ? MAX_VISIBLE_LANES : Math.max(0, ...layouts.map(({ lane }) => lane + 1))

    return {
        dates,
        layouts,
        overflowByDay: dates.map((_, col) => hidden.filter((layout) => coversCol(layout, col)).map(({ event }) => event)),
        minHeight: Math.max(MIN_WEEK_HEIGHT_PX, WEEK_HEADER_HEIGHT_PX + laneCount * (EVENT_HEIGHT_PX + EVENT_GAP_PX)),
    }
}

/**
 * Places the occurrences in the weeks of the grid. On every day an occurrence is either a bar or in `overflowByDay`, never both.
 * The button that opens the overflow takes the last visible lane of its day.
 */
export const computeWeekRows = (dates: readonly string[], events: readonly CalendarOccurrence[]) => {
    const sortedEvents = events.toSorted(compareEvents)
    return Array.from({ length: Math.ceil(dates.length / DAYS_IN_WEEK) }, (_, week) =>
        computeWeekRow(dates.slice(week * DAYS_IN_WEEK, (week + 1) * DAYS_IN_WEEK), sortedEvents),
    )
}
