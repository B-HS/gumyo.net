const FIRST_POSITION = 'a0'
const DIGITS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'
const MIDDLE_DIGIT = 'V'
const NEGATIVE_HEAD_END = 'Z'
const LAST_HEAD = 'z'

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
