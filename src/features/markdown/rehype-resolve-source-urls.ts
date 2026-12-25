import type { Root } from 'hast'
import { visit } from 'unist-util-visit'

const URL_PROPERTY_BY_TAG = new Map([
    ['a', 'href'],
    ['img', 'src'],
])
const HASH_PREFIX = '#'

/** Turns the relative links and images of a body into absolute URLs. Links within the page and values that do not resolve stay as they are. */
export const rehypeResolveSourceUrls = (baseUrl?: string) => (tree: Root) => {
    if (!baseUrl) return

    visit(tree, 'element', (node) => {
        const property = URL_PROPERTY_BY_TAG.get(node.tagName)
        const value = property ? node.properties[property] : undefined
        if (!property || typeof value !== 'string') return
        if (!value.trim() || value.trim().startsWith(HASH_PREFIX) || !URL.canParse(value, baseUrl)) return

        node.properties = { ...node.properties, [property]: new URL(value, baseUrl).href }
    })
}
