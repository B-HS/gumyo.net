import type { WeekStart } from '@entities/memo/settings/settings.schema'

/** What the periods of a condition count from. `today` is the day in the time zone of the browser. */
export type MemoCalendar = { today: string; weekStartsOn: WeekStart }
