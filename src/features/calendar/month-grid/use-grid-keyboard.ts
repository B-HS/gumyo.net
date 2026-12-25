'use client'

import type { KeyboardEvent } from 'react'
import type { CalendarOccurrence } from '@entities/hub-calendar/hub-calendar.type'
import { useCalendar } from '@features/calendar/calendar-context/calendar-context'
import { getElementAnchor, getOccurrenceAnchor } from '@features/calendar/calendar-context/occurrence-anchor'
import { DAYS_IN_WEEK } from '@features/calendar/month-grid/month-grid.constant'
import { addDaysToDateOnly } from '@shared/lib/date-only'

const BAR_SELECTOR = '[data-occurrence-id]'
const YEAR_MONTH_LENGTH = 7
const ARROW_DAYS = new Map([
    ['ArrowLeft', -1],
    ['ArrowRight', 1],
    ['ArrowUp', -DAYS_IN_WEEK],
    ['ArrowDown', DAYS_IN_WEEK],
])

const isSameMonth = (a: string, b: string) => a.slice(0, YEAR_MONTH_LENGTH) === b.slice(0, YEAR_MONTH_LENGTH)

/**
 * Handles every key of the month grid. Put the result on the `role='grid'` element.
 * A focused bar takes the keys for its own occurrence, and the grid itself takes them for the selected one. Other buttons keep their Enter, Space and Delete.
 */
export const useGridKeyboard = () => {
    const { today, month, selectedDate, selectedOccurrenceId, visibleEvents, showDate, selectOccurrence, openOverlay, closeOverlay, focusGrid } =
        useCalendar()

    const defaultDate = isSameMonth(today, month) ? today : month
    const findOccurrence = (id: string | null | undefined) => visibleEvents.find(({ occurrenceId }) => occurrenceId === id)

    const moveSelection = (days: number) => {
        focusGrid()
        showDate(selectedDate ? addDaysToDateOnly(selectedDate, days) : defaultDate)
    }

    const deleteOccurrence = (event: CalendarOccurrence) => {
        focusGrid()
        openOverlay({ kind: 'delete', event })
    }

    return (keyEvent: KeyboardEvent<HTMLDivElement>) => {
        const { key, target, currentTarget: grid, altKey, ctrlKey, metaKey } = keyEvent
        if (!(target instanceof Element) || !grid.contains(target) || altKey || ctrlKey || metaKey) return

        if (key === 'Escape') {
            selectOccurrence(null)
            closeOverlay()
            return
        }

        const arrowDays = ARROW_DAYS.get(key)
        if (arrowDays !== undefined) {
            keyEvent.preventDefault()
            moveSelection(arrowDays)
            return
        }

        const bar = target.closest<HTMLElement>(BAR_SELECTOR)
        if (!bar && target !== grid) return

        const event = findOccurrence(bar ? bar.dataset.occurrenceId : selectedOccurrenceId)
        if (event && (key === 'Delete' || key === 'Backspace')) {
            keyEvent.preventDefault()
            deleteOccurrence(event)
            return
        }
        if (event && key === 'F2') {
            keyEvent.preventDefault()
            openOverlay({ kind: 'edit', event, anchor: bar ? getElementAnchor(bar) : getOccurrenceAnchor(grid, event) })
            return
        }
        if (bar && event && (key === 'Enter' || key === ' ')) {
            keyEvent.preventDefault()
            openOverlay({ kind: 'detail', event, anchor: getElementAnchor(bar), shouldTakeFocus: true })
            return
        }
        if (!bar && key === 'Enter') {
            keyEvent.preventDefault()
            openOverlay({ kind: 'create', date: selectedDate ?? defaultDate })
        }
    }
}
