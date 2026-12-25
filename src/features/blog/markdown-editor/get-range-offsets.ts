import { ZERO_WIDTH_SPACE } from '@features/blog/markdown-editor/markdown-editor.constant'
import type { TextSelection } from '@features/blog/markdown-editor/markdown-editor.type'

const measureOffset = (root: HTMLElement, node: Node, offset: number) => {
    const range = document.createRange()
    range.selectNodeContents(root)
    range.setEnd(node, offset)

    return range.toString().replaceAll(ZERO_WIDTH_SPACE, '').length
}

export const getRangeOffsets = (root: HTMLElement, range: AbstractRange): TextSelection | null => {
    if (!root.contains(range.startContainer) || !root.contains(range.endContainer)) return null

    return {
        start: measureOffset(root, range.startContainer, range.startOffset),
        end: measureOffset(root, range.endContainer, range.endOffset),
    }
}
