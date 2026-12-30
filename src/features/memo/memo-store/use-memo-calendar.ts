'use client'

import type { MemoCalendar } from '@entities/memo/filter/memo-calendar.type'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'
import { useToday } from '@shared/hooks/use-today'

const BEFORE_HYDRATION = '1970-01-01'

/** What "this week" and the like mean for the user. */
export const useMemoCalendar = (): MemoCalendar => {
    const today = useToday() ?? BEFORE_HYDRATION
    const { settings } = useMemoState()
    return { today, weekStartsOn: settings.weekStartsOn }
}
