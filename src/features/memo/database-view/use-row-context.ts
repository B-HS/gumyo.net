'use client'

import { listProperties } from '@entities/memo/database/database-parts'
import type { MemoSource } from '@entities/memo/database/database.schema'
import type { RowContext } from '@entities/memo/database/row-filter'
import { useMe } from '@features/memo/database/use-me'
import { useMemoCalendar } from '@features/memo/memo-store/use-memo-calendar'

/** What the conditions of a view are compared with. */
export const useRowContext = (source: MemoSource | undefined): RowContext => {
    const calendar = useMemoCalendar()
    const me = useMe()
    return { properties: source === undefined ? [] : listProperties(source), calendar, me }
}
