import { formatKstDateTime } from '@shared/lib/date'

export const MISSING_VALUE = '—'

const HASH_PREVIEW_LENGTH = 8
const PERCENT_SCALE = 100
const PERCENT_DECIMALS = 2
const RATING_LOCALE = 'en-US'
const RATING_DECIMALS = 2
const MINUTE_MS = 60_000
const MINUTES_PER_HOUR = 60
const MINUTE_DIGITS = 2
const EX_SCORE_PER_NOTE = 2
const SIGNED_MS_DECIMALS = 1

export const formatHash = (value: string) => (value.length <= HASH_PREVIEW_LENGTH ? value : `${value.slice(0, HASH_PREVIEW_LENGTH)}…`)

export const formatPercent = (numerator: number, denominator: number) =>
    `${(denominator === 0 ? 0 : (numerator / denominator) * PERCENT_SCALE).toFixed(PERCENT_DECIMALS)}%`

export const formatRating = (points: number) =>
    points.toLocaleString(RATING_LOCALE, { minimumFractionDigits: RATING_DECIMALS, maximumFractionDigits: RATING_DECIMALS })

export const formatHoursMinutes = (ms: number) => {
    const totalMinutes = Math.round(ms / MINUTE_MS)
    return `${Math.floor(totalMinutes / MINUTES_PER_HOUR)}:${String(totalMinutes % MINUTES_PER_HOUR).padStart(MINUTE_DIGITS, '0')}`
}

export const formatBpmRange = (minBpm: number, maxBpm: number) => (minBpm === maxBpm ? String(minBpm) : `${minBpm}–${maxBpm}`)

export const getMaxExScore = (totalNotes: number) => totalNotes * EX_SCORE_PER_NOTE

/** Names a chart. One without uploaded metadata shows `untitledLabel` and the start of its hash, so its link is never empty. */
export const formatChartTitle = ({ title, sha256 }: { title: string; sha256: string }, untitledLabel: string) =>
    title.trim() || `${untitledLabel} ${formatHash(sha256)}`

/** Writes the whole milliseconds of the server inside a sentence. Use `EpochTime` where the time stands alone. */
export const formatEpochDateTime = (ms: number) => {
    const date = new Date(ms)
    return Number.isNaN(date.getTime()) ? MISSING_VALUE : formatKstDateTime(date.toISOString())
}

/** Writes an offset in milliseconds with its sign, such as `+3.2 ms`. */
export const formatSignedMs = (ms: number) => `${ms > 0 ? '+' : ''}${ms.toFixed(SIGNED_MS_DECIMALS)} ms`
