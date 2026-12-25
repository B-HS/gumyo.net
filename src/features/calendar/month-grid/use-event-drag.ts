'use client'

import { useState } from 'react'
import type { Announcements, DndContextProps, DragEndEvent, DragOverEvent, DragStartEvent, Over } from '@dnd-kit/core'
import { MouseSensor, pointerWithin, TouchSensor, useSensor, useSensors } from '@dnd-kit/core'
import { getEventCoordinates } from '@dnd-kit/utilities'
import type { CalendarEventPeriod, CalendarOccurrence } from '@entities/hub-calendar/hub-calendar.type'
import { moveEvent, resizeEvent } from '@features/calendar/month-grid/event-drag'
import { getWeekSegment } from '@features/calendar/month-grid/month-grid'
import {
    DAYS_IN_WEEK,
    POINTER_SENSOR_DISTANCE_PX,
    TOUCH_SENSOR_DELAY_MS,
    TOUCH_SENSOR_TOLERANCE_PX,
} from '@features/calendar/month-grid/month-grid.constant'
import type { EventDragData, ResizeEdge, WeekRow } from '@features/calendar/month-grid/month-grid.type'
import { CALENDAR_MESSAGES } from '@shared/calendar/messages/ko'
import { countDaysBetweenDateOnly } from '@shared/lib/date-only'

export type EventResizePreview = { event: CalendarOccurrence; edge: ResizeEdge; lane: number; period: CalendarEventPeriod }

type EventDrag = { data: EventDragData; grabbedDate: string; overDate: string | null }

type UseEventDragOptions = {
    rows: readonly WeekRow[]
    onStart?: (event: CalendarOccurrence) => void
    onMove: (event: CalendarOccurrence, period: CalendarEventPeriod) => void
    onResize: (event: CalendarOccurrence, period: CalendarEventPeriod) => void
}

const DND_CONTEXT_ID = 'calendar-dnd'
const WEEK_ROW_SELECTOR = '[data-week-row]'
const MOUSE_SENSOR_OPTIONS = { activationConstraint: { distance: POINTER_SENSOR_DISTANCE_PX } }
const TOUCH_SENSOR_OPTIONS = { activationConstraint: { delay: TOUCH_SENSOR_DELAY_MS, tolerance: TOUCH_SENSOR_TOLERANCE_PX } }

const isEventDragData = (data: unknown): data is EventDragData =>
    typeof data === 'object' && data !== null && 'event' in data && 'type' in data && (data.type === 'move' || data.type === 'resize')

const getOverDate = (over: Over | null) => {
    const date: unknown = over?.data.current?.date
    return typeof date === 'string' ? date : null
}

const announceTarget = (over: Over | null) => {
    const date = getOverDate(over)
    return date ? `${date} 위에 있습니다.` : '달력 밖에 있습니다.'
}

const ANNOUNCEMENTS: Announcements = {
    onDragStart: () => '일정을 잡았습니다.',
    onDragOver: ({ over }) => announceTarget(over),
    onDragEnd: ({ over }) => (getOverDate(over) ? '일정을 놓았습니다.' : '달력 밖에 놓아 바꾸지 않았습니다.'),
    onDragCancel: () => '끌기를 취소했습니다.',
}

const ACCESSIBILITY = { announcements: ANNOUNCEMENTS, screenReaderInstructions: { draggable: CALENDAR_MESSAGES.grid.dragInstructions } }

const getPointedColumn = (activatorEvent: Event) => {
    const row = activatorEvent.target instanceof Element ? activatorEvent.target.closest(WEEK_ROW_SELECTOR) : null
    const coordinates = getEventCoordinates(activatorEvent)
    if (!row || !coordinates) return null

    const { left, width } = row.getBoundingClientRect()
    const column = Math.floor(((coordinates.x - left) / width) * DAYS_IN_WEEK)
    return Number.isFinite(column) ? column : null
}

const getGrabbedDate = (rows: readonly WeekRow[], data: EventDragData, activatorEvent: Event) => {
    const dates = data.type === 'move' ? rows[data.weekIndex]?.dates : undefined
    const segment = dates && getWeekSegment(dates, data.event)
    if (!segment) return data.event.startDate

    const { startCol, span } = segment
    const column = getPointedColumn(activatorEvent) ?? startCol
    return dates[Math.min(Math.max(column, startCol), startCol + span - 1)]
}

const getPeriodAt = ({ data, grabbedDate }: EventDrag, date: string | null): CalendarEventPeriod => {
    if (data.type === 'resize') return date ? resizeEvent({ event: data.event, edge: data.edge, date }) : data.event
    return moveEvent({ event: data.event, dayDelta: date ? countDaysBetweenDateOnly(grabbedDate, date) : 0 })
}

/**
 * Moves and resizes the bars of the month grid. Spread `contextProps` on the `DndContext`, give the bars and handles `EventDragData` and the cells `EventDropData`.
 * A move keeps the grabbed day under the pointer, which needs `data-week-row` on every week. A drop outside the cells or without a change calls nothing.
 */
export const useEventDrag = ({ rows, onStart, onMove, onResize }: UseEventDragOptions) => {
    const [drag, setDrag] = useState<EventDrag | null>(null)
    const sensors = useSensors(useSensor(MouseSensor, MOUSE_SENSOR_OPTIONS), useSensor(TouchSensor, TOUCH_SENSOR_OPTIONS))

    const handleDragStart = ({ active, activatorEvent }: DragStartEvent) => {
        const data: unknown = active.data.current
        if (!isEventDragData(data)) return

        setDrag({ data, grabbedDate: getGrabbedDate(rows, data, activatorEvent), overDate: null })
        onStart?.(data.event)
    }

    const handleDragOver = ({ over }: DragOverEvent) => setDrag((current) => current && { ...current, overDate: getOverDate(over) })

    const handleDragCancel = () => setDrag(null)

    const handleDragEnd = ({ over }: DragEndEvent) => {
        setDrag(null)
        if (!drag) return

        const { event, type } = drag.data
        const period = getPeriodAt(drag, getOverDate(over))
        if (period.startDate === event.startDate && period.endDate === event.endDate) return

        const save = type === 'resize' ? onResize : onMove
        save(event, period)
    }

    const contextProps = {
        id: DND_CONTEXT_ID,
        sensors,
        collisionDetection: pointerWithin,
        accessibility: ACCESSIBILITY,
        onDragStart: handleDragStart,
        onDragOver: handleDragOver,
        onDragEnd: handleDragEnd,
        onDragCancel: handleDragCancel,
    } satisfies DndContextProps

    const resizePreview: EventResizePreview | null =
        drag?.data.type === 'resize'
            ? { event: drag.data.event, edge: drag.data.edge, lane: drag.data.lane, period: getPeriodAt(drag, drag.overDate) }
            : null

    return { contextProps, movedEvent: drag?.data.type === 'move' ? drag.data.event : null, resizePreview }
}
