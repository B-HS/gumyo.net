/** The part of a memo that an answer is from. */
export type QuotedPart = { pageId: string; blockId: string | null; quote: string | null }

const HIGHLIGHT_NAME = 'memo-quote'
const WHITESPACE = /\s+/g

const normalize = (text: string) => text.replaceAll(WHITESPACE, '')

const isWithin = (block: Element, others: readonly Element[]) => others.some((other) => other !== block && other.contains(block))

/** Finds the blocks of a part: the one that it begins with and those after it, as long as the quote goes on. */
export const findQuotedBlocks = (root: Element, { blockId, quote }: QuotedPart) => {
    if (blockId === null) return []
    const blocks = [...root.querySelectorAll('[data-block-id]')]
    const start = blocks.findIndex((block) => block.getAttribute('data-block-id') === blockId)
    if (start === -1) return []

    const whole = normalize(quote ?? '')
    const following = blocks.slice(start + 1)
    const end = following.findIndex((block) => {
        const text = normalize(block.textContent ?? '')
        return text === '' || !whole.includes(text)
    })
    const quoted = [blocks[start], ...following.slice(0, end === -1 ? following.length : end)].filter((block) => block !== undefined)
    return quoted.filter((block) => !isWithin(block, quoted))
}

/** Shows a part in a text and colors it without changing the text. Returns what takes the color away. */
export const showQuotedPart = (root: Element, part: QuotedPart) => {
    const blocks = findQuotedBlocks(root, part)
    blocks[0]?.scrollIntoView({ block: 'center' })
    if (blocks.length === 0 || !('highlights' in CSS)) return () => undefined

    const ranges = blocks.map((block) => {
        const range = new Range()
        range.selectNodeContents(block)
        return range
    })
    CSS.highlights.set(HIGHLIGHT_NAME, new Highlight(...ranges))
    return () => {
        CSS.highlights.delete(HIGHLIGHT_NAME)
    }
}
