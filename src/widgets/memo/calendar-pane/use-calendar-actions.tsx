'use client'

import { ArrowLeftToLine, ArrowRightToLine, FileText, Link2, PencilLine, SquarePen, Trash2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { CalendarOccurrence } from '@entities/hub-calendar/hub-calendar.type'
import type { CalendarItem } from '@entities/memo/calendar/calendar-items'
import { type BarChange, canMoveBars, changeBar, createBarValues } from '@entities/memo/database/row-bars'
import { canEdit } from '@entities/memo/access/page-rights'
import { useConnectionCommands } from '@features/memo/connection/use-connection-commands'
import { useEventCommands } from '@features/memo/calendar/use-event-commands'
import type { MemoAction } from '@features/memo/memo-action/memo-action.type'
import { openHref } from '@features/memo/memo-link/open-href'
import { useMemoStore } from '@features/memo/memo-store/use-memo-store'
import { formatDateOnly } from '@shared/lib/date-only'
import { createEventHref, createPageHref } from '@shared/memo/lib/memo-route'
import type { MemoDialog } from '@widgets/memo/memo-dialogs/memo-dialog.type'

/** The days and the clock of an event always go to the hub together. */
const movePeriod = ({ startDate, endDate, startTime, endTime, isAllDay }: CalendarOccurrence, change: BarChange) => {
    const { from, to } = changeBar({ from: startDate, to: endDate }, change)
    return { startDate: from, endDate: to, startTime, endTime, isAllDay }
}

/** What the user can do with something on the calendar. */
export const useCalendarActions = (onDialogOpen: (dialog: MemoDialog) => void) => {
    const store = useMemoStore()
    const t = useTranslations('memo')
    const { isReachable, change } = useEventCommands()
    const { createConnected } = useConnectionCommands()

    const getHref = (item: CalendarItem, day: string) =>
        item.kind === 'event'
            ? createEventHref(item.event.id, item.event.occurrenceDate)
            : createPageHref(item.page.id, { type: 'calendar', day, event: null })

    const canMove = (item: CalendarItem) => {
        if (item.kind === 'event') return isReachable
        return item.kind === 'row' && canEdit(item.page) && !item.page.isReadOnly && canMoveBars(item.dates)
    }

    /** Resolves once it stands where it was put. One that repeats asks first how much of it is meant. */
    const move = async (item: CalendarItem, barChange: BarChange) => {
        if (barChange.days === 0 || item.kind === 'reminder') return
        if (item.kind === 'row') {
            const values = createBarValues(item.page, item.dates, barChange)
            if (Object.keys(values).length > 0) store.change({ type: 'value.set', pageId: item.page.id, values })
            return
        }
        const changes = movePeriod(item.event, barChange)
        if (item.event.rrule === undefined) await change(item.event, changes, 'one')
        else onDialogOpen({ type: 'move-event', event: item.event, changes })
    }

    /** A memo about one meeting is called like it, with the day when there are more of them. */
    const writeMemo = async ({ id: uid, title, rrule, occurrenceDate }: CalendarOccurrence) => {
        const name = rrule === undefined ? title : `${title} ${formatDateOnly(occurrenceDate)}`
        const pageId = await createConnected({ kind: 'event', uid, occurrenceDate: rrule === undefined ? null : occurrenceDate }, name)
        if (pageId !== null) openHref(createPageHref(pageId, { type: 'calendar', day: occurrenceDate, event: null }))
    }

    const listMoveActions = (item: CalendarItem): readonly MemoAction[] =>
        canMove(item)
            ? [
                  { key: 'sooner', label: t('event.sooner'), icon: <ArrowLeftToLine />, onSelect: () => void move(item, { kind: 'move', days: -1 }) },
                  { key: 'later', label: t('event.later'), icon: <ArrowRightToLine />, onSelect: () => void move(item, { kind: 'move', days: 1 }) },
              ]
            : []

    const listActions = (item: CalendarItem): readonly MemoAction[] => {
        if (item.kind !== 'event') return listMoveActions(item)
        if (!isReachable) return []
        const { event } = item
        return [
            { key: 'edit', label: t('event.edit'), icon: <PencilLine />, onSelect: () => onDialogOpen({ type: 'event', event }) },
            { key: 'write', label: t('event.writeMemo'), icon: <SquarePen />, onSelect: () => void writeMemo(event) },
            { key: 'connect', label: t('event.pickMemo'), icon: <Link2 />, onSelect: () => onDialogOpen({ type: 'connect-memo', event }) },
            ...listMoveActions(item),
            {
                key: 'remove',
                label: t('event.remove'),
                icon: <Trash2 />,
                isDestructive: true,
                onSelect: () => onDialogOpen({ type: 'remove-event', event }),
            },
        ]
    }

    const listPageActions = (item: CalendarItem): readonly MemoAction[] =>
        item.kind === 'event'
            ? []
            : [
                  {
                      key: 'open',
                      label: t('connection.open'),
                      icon: <FileText />,
                      onSelect: () => void openHref(createPageHref(item.page.id, { type: 'all' })),
                  },
              ]

    return { getHref, canMove, move, writeMemo, listActions: (item: CalendarItem) => [...listPageActions(item), ...listActions(item)] }
}
