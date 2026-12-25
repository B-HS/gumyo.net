export type HourCount = { hour: string; count: number; errorCount: number }

const HOUR_COUNT = 24
const HOUR_MS = 60 * 60 * 1000

/**
 * Fills the hours without a request with zeros, because the hub answers only the others.
 * @param now - milliseconds. The last of the 24 hours is the one that contains it
 */
export const createHourRange = (rows: readonly HourCount[], now: number): HourCount[] => {
    const lastHour = Math.floor(now / HOUR_MS) * HOUR_MS
    const rowByHour = new Map(rows.map((row) => [Date.parse(row.hour), row]))

    return Array.from({ length: HOUR_COUNT }, (_, index) => {
        const time = lastHour - (HOUR_COUNT - 1 - index) * HOUR_MS
        const { count = 0, errorCount = 0 } = rowByHour.get(time) ?? {}
        return { hour: new Date(time).toISOString(), count, errorCount }
    })
}
