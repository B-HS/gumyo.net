import type { TripDayDetail } from '@entities/trip/trip/trip.type'

export type PrintDensity = 'regular' | 'compact' | 'tight'

const COMPACT_SCORE = 10
const TIGHT_SCORE = 12

const dayTextWeight = (day: TripDayDetail) =>
    [day.overview, day.planHeadline, day.planNote, day.closingHeadline, day.closingNote].reduce(
        (score, value) => score + (value === null || value.length < 80 ? 0 : 1),
        0,
    )

/** Picks a tighter spacing and type scale for an unusually full day. It never hides or clips content. */
export const getPrintDensity = (day: TripDayDetail): PrintDensity => {
    const score = day.scheduleItems.length + day.facts.length + day.routes.length + day.notes.length + dayTextWeight(day)

    if (score >= TIGHT_SCORE) return 'tight'
    if (score >= COMPACT_SCORE) return 'compact'
    return 'regular'
}
