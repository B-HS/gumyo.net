const FULL_PERCENT = 100

/** Limits a value to a range. `max` wins when the range is inverted, and `NaN` passes through. */
export const clamp = (value: number, min = -Infinity, max = Infinity) => Math.min(Math.max(value, min), max)

export const toPercent = (part: number, total: number) => (total === 0 ? 0 : (part / total) * FULL_PERCENT)
