import type { RootContent } from 'hast'

const UNREAD_TAG_NAMES = ['script', 'style']

export const CONTAINER_TAG_NAMES = [
    'address',
    'article',
    'aside',
    'center',
    'div',
    'fieldset',
    'figure',
    'footer',
    'form',
    'header',
    'main',
    'nav',
    'section',
]
const BLOCK_TAG_NAMES = [
    ...CONTAINER_TAG_NAMES,
    'blockquote',
    'details',
    'dl',
    'h1',
    'h2',
    'h3',
    'h4',
    'h5',
    'h6',
    'hr',
    'ol',
    'p',
    'pre',
    'table',
    'ul',
]

export const isBlock = (node: RootContent) => node.type === 'element' && BLOCK_TAG_NAMES.includes(node.tagName)

export const hasBlock = (node: RootContent): boolean => node.type === 'element' && (isBlock(node) || node.children.some(hasBlock))

export const hasContent = (node: RootContent): boolean => {
    if (node.type === 'text') return node.value.trim() !== ''
    if (node.type !== 'element' || UNREAD_TAG_NAMES.includes(node.tagName)) return false

    return node.tagName === 'img' || node.children.some(hasContent)
}
