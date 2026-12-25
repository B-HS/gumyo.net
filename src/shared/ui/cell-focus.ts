import type { FocusEvent } from 'react'

/**
 * Tells focus that came from the keyboard apart from focus that a pointer left or a closing layer returned after a click.
 * `:active` rules out controls that focus themselves on mouse down, which browsers report as `:focus-visible`.
 */
export const isKeyboardFocused = (element: Element) => element.matches(':focus-visible:not(:active)')

/**
 * Focus handler for a horizontally scrolling bar. Brings a cell that the keyboard reached fully into view, since browsers leave a partly visible one where it is.
 */
export const revealFocusedCell = ({ currentTarget: scrollArea, target: cell }: FocusEvent<HTMLElement>) => {
    if (!scrollArea.contains(cell) || !isKeyboardFocused(cell)) return

    const areaRect = scrollArea.getBoundingClientRect()
    const cellRect = cell.getBoundingClientRect()
    if (cellRect.width > areaRect.width) return

    const startOffset = Math.floor(cellRect.left - areaRect.left)
    const endOffset = Math.ceil(cellRect.right - areaRect.right)
    scrollArea.scrollLeft += Math.min(startOffset, 0) + Math.max(endOffset, 0)
}
