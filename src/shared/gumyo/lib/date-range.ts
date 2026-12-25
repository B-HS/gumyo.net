type DateRange = { from?: string; to?: string }

const KST_DAY_START = 'T00:00:00+09:00'
const KST_DAY_END = 'T23:59:59.999+09:00'

/**
 * Turns two days into the instants where they start and end in Korea. The hub reads a day without a time as a UTC day.
 * Not for the start and end of calendar events, which are clock times of their owner.
 */
export const toKstRange = ({ from, to }: DateRange): DateRange => ({
    from: from && `${from}${KST_DAY_START}`,
    to: to && `${to}${KST_DAY_END}`,
})
