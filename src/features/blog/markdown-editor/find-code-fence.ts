import type { TextSelection } from '@features/blog/markdown-editor/markdown-editor.type'

type CodeFence = { start: number; contentStart: number; contentEnd: number; closingStart: number; end: number }

type OpeningFence = Pick<CodeFence, 'start' | 'contentStart'> & { length: number }

const FENCE_LINE_PATTERN = /^[ \t]*(`{3,})([^`\n]*)$/gm

const isInFence = ({ start, end }: TextSelection, fence: CodeFence) =>
    start === end ? start > fence.start && start <= fence.closingStart : start >= fence.start && end <= fence.end

export const findCodeFence = (text: string, selection: TextSelection): CodeFence | null => {
    let opening: OpeningFence | null = null

    for (const { 0: line, 1: marker = '', 2: info = '', index } of text.matchAll(FENCE_LINE_PATTERN)) {
        const lineEnd = index + line.length

        if (!opening) {
            if (index > selection.start) return null

            opening = { start: index, contentStart: Math.min(text.length, lineEnd + 1), length: marker.length }
            continue
        }

        if (marker.length < opening.length || info.trim() !== '') continue

        const { start, contentStart } = opening
        const fence = { start, contentStart, contentEnd: Math.max(contentStart, index - 1), closingStart: index, end: lineEnd }
        if (isInFence(selection, fence)) return fence

        opening = null
    }

    if (!opening) return null

    const { start, contentStart } = opening
    const fence = { start, contentStart, contentEnd: text.length, closingStart: text.length, end: text.length }

    return isInFence(selection, fence) ? fence : null
}
