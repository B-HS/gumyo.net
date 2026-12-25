const POSITIVE_INT_PATTERN = /^[1-9]\d*$/

/** Reads a canonical positive integer. `041`, `1.0`, `abc` and values beyond the safe integer range give `null`. */
export const parsePositiveInt = (value: string) => {
    if (!POSITIVE_INT_PATTERN.test(value)) return null

    const parsed = Number(value)
    return Number.isSafeInteger(parsed) ? parsed : null
}
