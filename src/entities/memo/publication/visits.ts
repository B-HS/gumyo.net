import { addDaysToDateOnly } from '@shared/lib/date-only'

export type VisitDay = { date: string; count: number }

/** How far back the owner looks. */
export const VISIT_DAYS = 30

/** Every day up to today. The hub leaves out those on which nobody came. */
export const listVisitDays = (visited: readonly VisitDay[], today: string): readonly VisitDay[] => {
    const counts = new Map(visited.map(({ date, count }) => [date, count]))
    return Array.from({ length: VISIT_DAYS }, (_, index) => {
        const date = addDaysToDateOnly(today, index + 1 - VISIT_DAYS)
        return { date, count: counts.get(date) ?? 0 }
    })
}
