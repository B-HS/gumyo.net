import type { Element } from 'hast'

const HASH_PREFIX = '#'

export const readHashLinkTarget = ({ tagName, properties: { href } }: Element) => {
    if (tagName !== 'a' || typeof href !== 'string' || !href.startsWith(HASH_PREFIX)) return undefined

    const fragment = href.slice(HASH_PREFIX.length)
    try {
        return decodeURIComponent(fragment)
    } catch {
        return fragment
    }
}
