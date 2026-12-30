import { MISSING_VALUE } from '@shared/rbms/lib/format'
import { formatCount } from '@shared/ui/format-count'

const PERCENT_SCALE = 100
const RATIO_DECIMALS = 1

/** Writes a ratio between 0 and 1 as a percentage. */
export const formatAiRatio = (ratio: number | null, decimals = RATIO_DECIMALS) =>
    ratio === null ? MISSING_VALUE : `${(ratio * PERCENT_SCALE).toFixed(decimals)}%`

export const formatAiMs = (ms: number | null) => (ms === null ? MISSING_VALUE : `${ms} ms`)

export const formatSignedCount = (value: number | null) => (value === null ? MISSING_VALUE : `${value > 0 ? '+' : ''}${formatCount(value)}`)
