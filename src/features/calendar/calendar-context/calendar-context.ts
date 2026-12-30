'use client'

import { createContext, type RefObject, useContext } from 'react'
import type { CalendarEventChanges, CalendarGroup, CalendarOccurrence } from '@entities/hub-calendar/hub-calendar.type'
import type { CalendarEventFormValues, CalendarGroupFormValues, RecurrenceScope } from '@entities/hub-calendar/hub-calendar.validate'
import type { CalendarOverlay, ScopeRequest } from '@features/calendar/calendar-context/calendar-overlay.type'
import type { WeekRow } from '@features/calendar/month-grid/month-grid.type'

export type CalendarContextValue = {
    today: string
    /** First day of the chosen month. The header shows it. */
    month: string
    /** First day of the month that `weekRows` shows. It stays on the earlier month until the chosen one has loaded. */
    gridMonth: string
    selectedDate: string | null
    /** `null` as soon as the occurrence is no longer one of `visibleEvents`. */
    selectedOccurrenceId: string | null
    groups: readonly CalendarGroup[]
    visibleEvents: readonly CalendarOccurrence[]
    weekRows: readonly WeekRow[]
    isRefreshing: boolean
    loadError: Error | null
    overlay: CalendarOverlay | null
    scopeRequest: ScopeRequest | null
    gridRef: RefObject<HTMLDivElement | null>
    retry: () => void
    /** Moves by whole months and clears the selection. */
    showMonth: (offset: number) => void
    /** Selects the day and moves to its month. */
    showDate: (date: string) => void
    showToday: () => void
    selectDate: (date: string | null) => void
    selectOccurrence: (event: CalendarOccurrence | null) => void
    openOverlay: (overlay: CalendarOverlay) => void
    closeOverlay: () => void
    createEvent: (values: CalendarEventFormValues) => Promise<boolean>
    /** Resolves after the save with whether it worked. A recurring event asks for the scope first, and closing that question gives `false`. */
    changeEvent: (event: CalendarOccurrence, changes: CalendarEventChanges) => Promise<boolean>
    removeEvent: (event: CalendarOccurrence) => Promise<boolean>
    /** Saves `scopeRequest` with the chosen scope. A refused save gives `false` and keeps the request. `null` drops it. */
    answerScope: (scope: RecurrenceScope | null) => Promise<boolean>
    createGroup: (values: CalendarGroupFormValues) => Promise<boolean>
    changeGroup: (id: string, changes: Partial<Omit<CalendarGroup, 'id' | 'eventCount'>>) => Promise<boolean>
    /** Rejects with the error of the hub, because the dialog asks again after some refusals. */
    removeGroup: (request: { id: string; moveTo?: string }) => Promise<unknown>
    focusGrid: () => void
}

export const CalendarContext = createContext<CalendarContextValue | null>(null)

export const useCalendar = () => {
    const value = useContext(CalendarContext)
    if (value === null) throw new Error('useCalendar must be used within CalendarContext')
    return value
}
