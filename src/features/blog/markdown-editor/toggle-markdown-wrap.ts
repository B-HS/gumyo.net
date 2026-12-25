import { findMarkdownSpans, type MarkdownMarker } from '@features/blog/markdown-editor/find-markdown-spans'
import { getLineRange } from '@features/blog/markdown-editor/get-line-range'
import type { TextEdit, TextSelection } from '@features/blog/markdown-editor/markdown-editor.type'

const MARKERS_ONLY_PATTERN = /^[*~]*$/

const findSurroundingSpan = (text: string, { start, end }: TextSelection, marker: MarkdownMarker) => {
    const line = getLineRange(text, start)
    const span = findMarkdownSpans(text.slice(line.start, line.end)).find(
        (item) => item.marker === marker && line.start + item.contentStart <= start && line.start + item.contentEnd >= end,
    )

    return span ? { span, offset: line.start } : null
}

const findSelectedSpan = (text: string, { start, end }: TextSelection, marker: MarkdownMarker) => {
    const selectedText = text.slice(start, end)
    const span = findMarkdownSpans(selectedText).find(
        (item) =>
            item.marker === marker &&
            MARKERS_ONLY_PATTERN.test(selectedText.slice(0, item.start)) &&
            MARKERS_ONLY_PATTERN.test(selectedText.slice(item.end)),
    )

    return span ? { span, offset: start } : null
}

export const toggleMarkdownWrap = (text: string, selection: TextSelection, marker: MarkdownMarker): TextEdit => {
    const { start, end } = selection
    const surrounding = findSurroundingSpan(text, selection, marker)
    const found = surrounding ?? findSelectedSpan(text, selection, marker)

    if (!found) {
        return {
            text: `${text.slice(0, start)}${marker}${text.slice(start, end)}${marker}${text.slice(end)}`,
            selection: { start: start + marker.length, end: end + marker.length },
        }
    }

    const { span, offset } = found
    const content = text.slice(offset + span.contentStart, offset + span.contentEnd)

    return {
        text: `${text.slice(0, offset + span.start)}${content}${text.slice(offset + span.end)}`,
        selection: surrounding ? { start: start - marker.length, end: end - marker.length } : { start, end: end - marker.length * 2 },
    }
}
