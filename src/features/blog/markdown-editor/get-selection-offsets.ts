import { getRangeOffsets } from '@features/blog/markdown-editor/get-range-offsets'

export const getSelectionOffsets = (root: HTMLElement) => {
    const selection = window.getSelection()
    if (!selection || selection.rangeCount === 0) return null

    return getRangeOffsets(root, selection.getRangeAt(0))
}
