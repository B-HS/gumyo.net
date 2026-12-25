import { findCodeFence } from '@features/blog/markdown-editor/find-code-fence'
import type { TextEdit, TextSelection } from '@features/blog/markdown-editor/markdown-editor.type'

const FENCE_CHARACTER = '`'
const FENCE_MIN_LENGTH = 3
const FENCE_RUN_PATTERN = /^[ \t]*(`{3,})/gm

const createFence = (content: string) => {
    const longestRun = [...content.matchAll(FENCE_RUN_PATTERN)].reduce((longest, [, run = '']) => Math.max(longest, run.length), 0)

    return FENCE_CHARACTER.repeat(Math.max(FENCE_MIN_LENGTH, longestRun + 1))
}

export const toggleCodeFence = (text: string, selection: TextSelection): TextEdit => {
    const { start, end } = selection
    const block = findCodeFence(text, selection)

    if (block) {
        const toUnwrapped = (position: number) =>
            Math.max(block.contentStart, Math.min(block.contentEnd, position)) - (block.contentStart - block.start)

        return {
            text: `${text.slice(0, block.start)}${text.slice(block.contentStart, block.contentEnd)}${text.slice(block.end)}`,
            selection: { start: toUnwrapped(start), end: toUnwrapped(end) },
        }
    }

    const selectedText = text.slice(start, end)
    const fence = createFence(selectedText)
    const before = start > 0 && text[start - 1] !== '\n' ? '\n' : ''
    const after = end < text.length && text[end] !== '\n' ? '\n' : ''
    const opening = `${before}${fence}\n`
    const innerStart = start + opening.length

    return {
        text: `${text.slice(0, start)}${opening}${selectedText}\n${fence}${after}${text.slice(end)}`,
        selection: { start: innerStart, end: innerStart + selectedText.length },
    }
}
