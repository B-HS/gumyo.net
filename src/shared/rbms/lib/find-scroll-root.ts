const SCROLLING = ['auto', 'scroll']

/** Finds what scrolls an element up and down: an area such as that of `PageFrame`, or `null` for the document. */
export const findScrollRoot = (element: Element): Element | null => {
    const { parentElement } = element
    if (parentElement === null || parentElement === document.body) return null

    return SCROLLING.includes(getComputedStyle(parentElement).overflowY) ? parentElement : findScrollRoot(parentElement)
}
