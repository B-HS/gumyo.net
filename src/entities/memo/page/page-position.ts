const FIRST_POSITION = 'a0'
const DIGITS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'
const LAST_DIGIT = 'z'
const MIDDLE_DIGIT = 'V'
const NEGATIVE_HEAD_END = 'Z'
const LAST_HEAD = 'z'
const FIRST_HEAD = 'A'

const shiftLetter = (letter: string, step: number) => String.fromCharCode(letter.charCodeAt(0) + step)

const getIntegerLength = (head: string) => (head >= 'a' ? head.charCodeAt(0) - 'a'.charCodeAt(0) : 'Z'.charCodeAt(0) - head.charCodeAt(0)) + 2

const countUp = (digits: string): { digits: string; hasOverflow: boolean } => {
    const last = digits.at(-1)
    if (last === undefined) return { digits: '', hasOverflow: true }

    const next = DIGITS[DIGITS.indexOf(last) + 1]
    if (next !== undefined) return { digits: `${digits.slice(0, -1)}${next}`, hasOverflow: false }

    const rest = countUp(digits.slice(0, -1))
    return { digits: `${rest.digits}${DIGITS[0]}`, hasOverflow: rest.hasOverflow }
}

const createNextInteger = (integer: string) => {
    const head = integer.slice(0, 1)
    const { digits, hasOverflow } = countUp(integer.slice(1))
    if (!hasOverflow) return `${head}${digits}`
    if (head === LAST_HEAD) return null
    if (head === NEGATIVE_HEAD_END) return FIRST_POSITION
    return `${shiftLetter(head, 1)}${head < NEGATIVE_HEAD_END ? digits.slice(1) : `${digits}${DIGITS[0]}`}`
}

/**
 * Creates the place after `last`, in the notation of `fractional-indexing` that the hub counts in as well.
 * Places are compared by their bytes, so sort them with `comparePositions` and not with a locale.
 */
export const createPositionAfter = (last: string | null) => {
    if (last === null) return FIRST_POSITION
    return createNextInteger(last.slice(0, getIntegerLength(last))) ?? `${last}${MIDDLE_DIGIT}`
}

export const comparePositions = (left: string, right: string) => {
    if (left === right) return 0
    return left < right ? -1 : 1
}

const findMiddle = (after: string, before: string | null): string => {
    if (before !== null) {
        const count = [...before].findIndex((digit, index) => (after[index] ?? DIGITS[0]) !== digit)
        if (count > 0) return `${before.slice(0, count)}${findMiddle(after.slice(count), before.slice(count))}`
    }
    const first = after === '' ? 0 : DIGITS.indexOf(after.slice(0, 1))
    const last = before === null ? DIGITS.length : DIGITS.indexOf(before.slice(0, 1))
    if (last - first > 1) return DIGITS.charAt(Math.round((first + last) / 2))
    if (before !== null && before.length > 1) return before.slice(0, 1)
    return `${DIGITS.charAt(first)}${findMiddle(after.slice(1), null)}`
}

const countDown = (digits: string): { digits: string; hasUnderflow: boolean } => {
    const last = digits.at(-1)
    if (last === undefined) return { digits: '', hasUnderflow: true }

    const former = DIGITS[DIGITS.indexOf(last) - 1]
    if (former !== undefined) return { digits: `${digits.slice(0, -1)}${former}`, hasUnderflow: false }

    const rest = countDown(digits.slice(0, -1))
    return { digits: `${rest.digits}${LAST_DIGIT}`, hasUnderflow: rest.hasUnderflow }
}

const createFormerInteger = (integer: string) => {
    const head = integer.slice(0, 1)
    const { digits, hasUnderflow } = countDown(integer.slice(1))
    if (!hasUnderflow) return `${head}${digits}`
    if (head === FIRST_POSITION.slice(0, 1)) return `${NEGATIVE_HEAD_END}${LAST_DIGIT}`
    if (head === FIRST_HEAD) return null
    return `${shiftLetter(head, -1)}${head > NEGATIVE_HEAD_END ? digits.slice(1) : `${digits}${LAST_DIGIT}`}`
}

/** Creates a place between two others, or before the first or after the last one where there is no other. */
export const createPositionBetween = (after: string | null, before: string | null): string => {
    if (before === null) return createPositionAfter(after)
    const beforeInteger = before.slice(0, getIntegerLength(before))
    const beforeFraction = before.slice(beforeInteger.length)
    if (after === null) {
        const former = beforeFraction === '' ? createFormerInteger(beforeInteger) : beforeInteger
        return former ?? `${beforeInteger}${findMiddle('', beforeFraction)}`
    }

    const integer = after.slice(0, getIntegerLength(after))
    const fraction = after.slice(integer.length)
    if (integer === beforeInteger) return `${integer}${findMiddle(fraction, beforeFraction)}`
    const next = createNextInteger(integer)
    return next !== null && next < before ? next : `${integer}${findMiddle(fraction, null)}`
}
