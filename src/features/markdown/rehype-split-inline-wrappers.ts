import type { Element, ElementContent, Root, RootContent } from 'hast'
import { hasBlock, isBlock } from '@features/markdown/hast-block'
import { isBlockPart, wrapLines } from '@features/markdown/wrap-lines'

const LINK_TAG_NAME = 'a'
const CODE_BLOCK_TAG_NAME = 'pre'

const hasLink = (node: RootContent): boolean => node.type === 'element' && (node.tagName === LINK_TAG_NAME || node.children.some(hasLink))

const splitWrappers = <Node extends RootContent>(nodes: Node[]): (Node | ElementContent)[] =>
    nodes.flatMap((node): (Node | ElementContent)[] => {
        if (node.type !== 'element' || node.tagName === CODE_BLOCK_TAG_NAME) return [node]

        node.children = splitWrappers(node.children)
        const isLink = node.tagName === LINK_TAG_NAME
        const isSplit = !isBlock(node) && !isBlockPart(node) && (node.children.some(hasBlock) || (isLink && node.children.some(hasLink)))
        if (!isSplit) return [node]

        const { id, ...properties } = node.properties
        const anchors: Element[] = id ? [{ type: 'element', tagName: 'span', properties: { id }, children: [] }] : []
        const lines = wrapLines(node.children, {
            createWrapper: (children) => ({ ...node, properties: { ...properties }, children }),
            isKept: (child) => isLink && !hasBlock(child) && !isBlockPart(child) && hasLink(child),
        })

        return [...anchors, ...lines]
    })

/**
 * Moves an inline element that holds blocks, such as a link around a card, into each of those blocks.
 * An inline element takes no block margin, and a heading inside a link would get a second link of its own.
 */
export const rehypeSplitInlineWrappers = () => (tree: Root) => {
    tree.children = splitWrappers(tree.children)
}
