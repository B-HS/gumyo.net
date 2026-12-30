'use client'

import { useQuery } from '@tanstack/react-query'
import { connectedPagesQueryOptions } from '@entities/hub-memo/hub-memo.query'
import type { ConnectedPageOf } from '@entities/hub-memo/hub-memo.schema'
import type { CalendarItem } from '@entities/memo/calendar/calendar-items'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'

const STALE_MS = 60_000

/** The memos that events are connected to. */
export const useConnectedPages = (items: readonly CalendarItem[]) => {
    const { pages } = useMemoState()
    const uids = [...new Set(items.flatMap((item) => (item.kind === 'event' ? [item.event.id] : [])))].toSorted()

    const { data = [] } = useQuery({ ...connectedPagesQueryOptions('event', uids), staleTime: STALE_MS, placeholderData: (former) => former })
    const known = data.filter((found) => found.kind === 'event').filter(({ page }) => pages.get(page.id)?.trashedAt === null)

    /** Those of one time that an event happens, and of the event as a whole. */
    const listOf = (uid: string, date: string): readonly ConnectedPageOf<'event'>[] =>
        known.filter((found) => found.uid === uid && (found.occurrenceDate === null || found.occurrenceDate === date))

    /** Those of its other times, the newest first. */
    const listOthers = (uid: string, date: string): readonly ConnectedPageOf<'event'>[] =>
        known
            .filter((found) => found.uid === uid && found.occurrenceDate !== null && found.occurrenceDate !== date)
            .toSorted((left, right) => ((left.occurrenceDate ?? '') < (right.occurrenceDate ?? '') ? 1 : -1))

    return { listOf, listOthers }
}
