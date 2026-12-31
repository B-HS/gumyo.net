import { createOffsetRange } from '@features/blog/markdown-editor/create-offset-range'
import type { TextSelection } from '@features/blog/markdown-editor/markdown-editor.type'

export const setSelectionOffsets = (root: HTMLElement, selection: TextSelection) => {
    const current = window.getSelection()
    if (!current) return

    current.removeAllRanges()
    current.addRange(createOffsetRange(root, selection))
}
