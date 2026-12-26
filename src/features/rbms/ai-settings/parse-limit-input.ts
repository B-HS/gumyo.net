const DIGITS_ONLY = /^\d+$/

/** Reads a whole number that may have commas. Anything else and a number outside the bounds give `null`. */
export const parseLimitInput = (text: string, { min, max }: { min: number; max: number }) => {
    const digits = text.replaceAll(',', '').trim()
    if (!DIGITS_ONLY.test(digits)) return null

    const value = Number(digits)
    return value >= min && value <= max ? value : null
}
