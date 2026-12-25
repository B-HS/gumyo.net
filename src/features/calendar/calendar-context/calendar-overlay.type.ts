import type { CalendarEventChanges, CalendarOccurrence } from '@entities/hub-calendar/hub-calendar.type'
import type { PointerAnchor } from '@shared/calendar/ui/pointer-popover-anchor'

/** The one window that is open over the calendar. `shouldTakeFocus` is false only when a double click on a bar opened the detail, so that the keys keep reaching the grid. */
export type CalendarOverlay =
    | { kind: 'create'; date: string }
    | { kind: 'detail'; event: CalendarOccurrence; anchor: PointerAnchor; shouldTakeFocus: boolean }
    | { kind: 'edit'; event: CalendarOccurrence; anchor: PointerAnchor }
    | { kind: 'delete'; event: CalendarOccurrence }
    | { kind: 'day'; date: string }
    | { kind: 'search' }

export type ScopeRequest = {
    event: CalendarOccurrence
    action: { type: 'update'; changes: CalendarEventChanges } | { type: 'delete' }
}
