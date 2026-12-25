import type { CalendarOccurrence } from '@entities/hub-calendar/hub-calendar.type'

export type WeekSegment = {
    startCol: number
    span: number
    isStart: boolean
    isEnd: boolean
}

export type EventLayout = WeekSegment & {
    event: CalendarOccurrence
    lane: number
}

export type WeekRow = {
    dates: readonly string[]
    layouts: readonly EventLayout[]
    overflowByDay: readonly (readonly CalendarOccurrence[])[]
    minHeight: number
}

export type ResizeEdge = 'start' | 'end'

export type EventDragData =
    | { type: 'move'; event: CalendarOccurrence; weekIndex: number; startCol: number }
    | { type: 'resize'; event: CalendarOccurrence; edge: ResizeEdge; lane: number }

export type EventDropData = { date: string }
