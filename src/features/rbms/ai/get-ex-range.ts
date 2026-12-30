import { clamp } from '@shared/lib/math'

const PADDING = 0.02
const MIN_SPAN = 0.1

/** The part of the EX axis that a chart shows: around the given ratios, never less than a tenth, and inside 0 and 1. */
export const getExRange = (ratios: readonly number[]) => {
    const min = clamp(Math.min(...ratios) - PADDING, 0, 1)
    return { min, max: clamp(Math.max(min + MIN_SPAN, Math.max(...ratios) + PADDING), 0, 1) }
}
