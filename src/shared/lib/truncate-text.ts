const WHITESPACE_RUN = /\s+/g

/**
 * Collapses whitespace and cuts the text at a code point boundary.
 * @param maxLength - maximum number of code points including the ellipsis
 */
export const truncateText = (text: string, maxLength: number, { ellipsis = '' }: { ellipsis?: string } = {}) => {
    const characters = Array.from(text.replace(WHITESPACE_RUN, ' ').trim())
    if (characters.length <= maxLength) return characters.join('')

    const kept = characters.slice(0, maxLength - Array.from(ellipsis).length)
    return `${kept.join('').trimEnd()}${ellipsis}`
}
