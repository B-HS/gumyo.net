import { findCodeFence } from '@features/blog/markdown-editor/find-code-fence'
import { findMarkdownSpans, type MarkdownMarker } from '@features/blog/markdown-editor/find-markdown-spans'
import { getLineRange } from '@features/blog/markdown-editor/get-line-range'
import { EMPTY_MARKDOWN_STYLES } from '@features/blog/markdown-editor/markdown-editor.constant'
import type { MarkdownStyles } from '@features/blog/markdown-editor/markdown-editor.type'

const LINK_PATTERN = /\[(?:\\.|[^\]\\])*\]\([^)]*\)/g

export const detectMarkdownStyle = (text: string, position: number): MarkdownStyles => {
    if (!text || position < 0 || position > text.length) return EMPTY_MARKDOWN_STYLES
    if (findCodeFence(text, { start: position, end: position })) return { ...EMPTY_MARKDOWN_STYLES, isCode: true }

    const { start, end } = getLineRange(text, position)
    const line = text.slice(start, end)
    const offset = position - start
    const spans = findMarkdownSpans(line).filter(({ contentStart, contentEnd }) => offset >= contentStart && offset <= contentEnd)
    const hasMarker = (marker: MarkdownMarker) => spans.some((span) => span.marker === marker)

    return {
        isBold: hasMarker('**'),
        isItalic: hasMarker('*'),
        isStrikethrough: hasMarker('~~'),
        isCode: false,
        isLink: [...line.matchAll(LINK_PATTERN)].some((match) => offset >= match.index && offset <= match.index + match[0].length),
    }
}
