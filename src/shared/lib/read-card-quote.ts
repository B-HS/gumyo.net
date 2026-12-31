import type { Element, ElementContent } from 'hast'
import { toString } from 'hast-util-to-string'
import { CARD_LINK_TITLE } from '@shared/constants/card-link-title'

const isBlank = (node: ElementContent) => node.type === 'text' && node.value.trim() === ''

/** Reads a quote that begins with the link of a card, and gives the elements below that link. Any other quote is `null`. */
export const readCardQuote = ({ children }: Element) => {
    const [line, ...rest] = children.filter((node) => !isBlank(node))
    if (line?.type !== 'element' || line.tagName !== 'p') return null
    const [link, ...others] = line.children.filter((node) => !isBlank(node))
    if (link?.type !== 'element' || link.tagName !== 'a' || others.length > 0) return null
    const { title, href } = link.properties
    if (title !== CARD_LINK_TITLE || typeof href !== 'string' || href === '') return null
    return { url: href, title: toString(link).trim(), rest: rest.filter((node) => node.type === 'element') }
}
