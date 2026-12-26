import { formatKstDateTime } from '@shared/lib/date'
import { formatCount } from '@shared/ui/format-count'

export const MISSING_VALUE = '—'

const PERCENT_SCALE = 100
const RATIO_DECIMALS = 1

/** Writes a ratio between 0 and 1 as a percentage. */
export const formatAiRatio = (ratio: number | null, decimals = RATIO_DECIMALS) =>
    ratio === null ? MISSING_VALUE : `${(ratio * PERCENT_SCALE).toFixed(decimals)}%`

export const formatAiMs = (ms: number | null) => (ms === null ? MISSING_VALUE : `${ms} ms`)

export const formatSignedCount = (value: number | null) => (value === null ? MISSING_VALUE : `${value > 0 ? '+' : ''}${formatCount(value)}`)

/** Writes the whole milliseconds of the server inside a sentence. Use `EpochTime` where the time stands alone. */
export const formatEpochDateTime = (ms: number) => {
    const date = new Date(ms)
    return Number.isNaN(date.getTime()) ? MISSING_VALUE : formatKstDateTime(date.toISOString())
}
