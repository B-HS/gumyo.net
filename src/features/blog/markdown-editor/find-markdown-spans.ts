export type MarkdownMarker = '**' | '*' | '~~'

type MarkdownSpan = { marker: MarkdownMarker; start: number; contentStart: number; contentEnd: number; end: number }

type Opener = { character: string; start: number; length: number; runLength: number; canClose: boolean }

const LITERAL_PATTERN = /\\\S|(?<!`)(`+)(?!`)[^\n]*?(?<!`)\1(?!`)/g
const LITERAL_FILLER = 'x'
const MARKER_RUN_PATTERN = /\*+|(?<!~)~~(?!~)/g
const STRONG_LENGTH = 2
const RUN_LENGTH_FACTOR = 3

const isBlank = (character: string | undefined) => character === undefined || character.trim() === ''

const getMarker = (character: string, length: number): MarkdownMarker => {
    if (character === '~') return '~~'

    return length === STRONG_LENGTH ? '**' : '*'
}

const isAmbiguousPair = (openerLength: number, closerLength: number) =>
    (openerLength + closerLength) % RUN_LENGTH_FACTOR === 0 && openerLength % RUN_LENGTH_FACTOR !== 0

export const findMarkdownSpans = (text: string) => {
    const source = text.replace(LITERAL_PATTERN, (literal) => LITERAL_FILLER.repeat(literal.length))
    const openers: Opener[] = []
    const spans: MarkdownSpan[] = []

    for (const { 0: run, index } of source.matchAll(MARKER_RUN_PATTERN)) {
        const character = run.charAt(0)
        const canOpen = !isBlank(source[index + run.length])
        const canClose = !canOpen || !isBlank(source[index - 1])
        let start = index
        let length = run.length

        while (canClose && length > 0) {
            const openerIndex = openers.findLastIndex(
                (item) => item.character === character && !((item.canClose || canOpen) && isAmbiguousPair(item.runLength, run.length)),
            )
            const opener = openers[openerIndex]
            if (!opener) break

            const markerLength = Math.min(opener.length, length, STRONG_LENGTH)
            const contentStart = opener.start + opener.length
            const remainingLength = opener.length - markerLength
            spans.push({
                marker: getMarker(character, markerLength),
                start: contentStart - markerLength,
                contentStart,
                contentEnd: start,
                end: start + markerLength,
            })
            openers.splice(openerIndex, Infinity, ...(remainingLength > 0 ? [{ ...opener, length: remainingLength }] : []))
            start += markerLength
            length -= markerLength
        }

        if (canOpen && length > 0) openers.push({ character, start, length, runLength: run.length, canClose })
    }

    return spans
}
