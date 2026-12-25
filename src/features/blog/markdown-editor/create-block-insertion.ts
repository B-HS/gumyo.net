import type { TextEdit } from '@features/blog/markdown-editor/markdown-editor.type'
import { replaceSelection } from '@features/blog/markdown-editor/replace-selection'

const LINE_BREAK = '\n'
const BLANK_LINE_BREAK_COUNT = 2

const createMissingBreaks = (neighbor: string, blankEdge: string) => {
    if (blankEdge.length === neighbor.length) return ''

    return LINE_BREAK.repeat(Math.max(0, BLANK_LINE_BREAK_COUNT - (blankEdge.split(LINE_BREAK).length - 1)))
}

export const createBlockInsertion = (text: string, position: number, block: string): TextEdit => {
    const [before, after] = [text.slice(0, position), text.slice(position)]
    const leadingBreaks = createMissingBreaks(before, before.slice(before.trimEnd().length))
    const trailingBreaks = createMissingBreaks(after, after.slice(0, after.length - after.trimStart().length))

    return replaceSelection(text, { start: position, end: position }, `${leadingBreaks}${block}${trailingBreaks}`)
}
