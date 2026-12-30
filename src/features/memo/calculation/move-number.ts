import type { EditorState } from '@tiptap/pm/state'
import { readLine } from '@features/memo/calculation/answers'

/** A number in a line, with how many stand before it. */
export type FoundNumber = { from: number; to: number; text: string; lineStart: number; index: number }

const NUMBER_PATTERN = /(?<![\p{L}\p{N}_.,])(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?(?![\p{N}_])/gu
/** A line that is worked out: a value with a name, or a sum with its answer. */
const CALCULATED_LINE = /[^\s=<>!:]\s*=\s*\S/u
const EQUALS = '='
const NAMED_VALUE = /^\s*\p{L}[\p{L}\p{N}_]*\s*=/u
const MIN_ROUND_ZEROS = 2

/** The number at the cursor. The answer of a sum is none, because it follows the others. */
export const findNumber = ({ selection: { $from, empty } }: EditorState): FoundNumber | null => {
    const { parent } = $from
    if (!empty || !parent.isTextblock || parent.type.spec.code === true || !parent.textContent.includes(EQUALS)) return null
    const line = readLine(parent)
    if (!CALCULATED_LINE.test(line)) return null
    const end = NAMED_VALUE.test(line) ? line.length : line.lastIndexOf(EQUALS)
    const lineStart = $from.start()
    const numbers = [...line.matchAll(NUMBER_PATTERN)]
    const index = numbers.findIndex(({ index: at, 0: text }) => at <= $from.parentOffset && $from.parentOffset <= at + text.length)
    const found = numbers[index]
    if (found === undefined || found.index >= end) return null
    return { from: lineStart + found.index, to: lineStart + found.index + found[0].length, text: found[0], lineStart, index }
}

export type NumberStep = { step: number; decimals: number }

/** `18,000` goes by thousands, `12` by one and `0.25` by hundredths. */
export const readStep = (text: string): NumberStep => {
    const digits = text.replaceAll(',', '')
    const decimals = digits.split('.')[1]?.length ?? 0
    if (decimals > 0) return { step: 10 ** -decimals, decimals }
    const zeros = /0*$/.exec(digits)?.[0].length ?? 0
    return { step: Number(digits) !== 0 && zeros >= MIN_ROUND_ZEROS ? 10 ** zeros : 1, decimals }
}

/** It does not go below zero, because a minus would belong to the sum. */
export const moveNumber = (text: string, steps: number, { step, decimals }: NumberStep) => {
    const value = Math.max(0, Number(text.replaceAll(',', '')) + steps * step)
    return new Intl.NumberFormat('en-US', {
        useGrouping: text.includes(','),
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
    }).format(value)
}
