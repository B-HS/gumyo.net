import { createOffsetRange } from '@features/blog/markdown-editor/create-offset-range'

/** Where a letter stands, from the corner of the text to the bottom of its line. */
export const getTextPlace = (root: HTMLElement, offset: number) => {
    const { left, bottom } = createOffsetRange(root, { start: offset, end: offset + 1 }).getBoundingClientRect()
    const frame = root.getBoundingClientRect()

    return { left: left - frame.left, top: bottom - frame.top }
}
