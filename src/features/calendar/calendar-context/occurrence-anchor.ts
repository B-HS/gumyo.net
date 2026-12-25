import type { CalendarOccurrence } from '@entities/hub-calendar/hub-calendar.type'
import type { PointerAnchor } from '@shared/calendar/ui/pointer-popover-anchor'

/** Returns the bottom left corner of the element. */
export const getElementAnchor = (element: Element): PointerAnchor => {
    const { left, bottom } = element.getBoundingClientRect()
    return { x: left, y: bottom }
}

/** Finds where to open a window for an occurrence: at its bar, else at the day it starts on, else at the first day of the grid. */
export const getOccurrenceAnchor = (grid: HTMLElement, { occurrenceId, startDate }: CalendarOccurrence) =>
    getElementAnchor(
        grid.querySelector(`[data-occurrence-id="${CSS.escape(occurrenceId)}"]`) ??
            grid.querySelector(`[data-date="${startDate}"]`) ??
            grid.querySelector('[data-date]') ??
            grid,
    )
