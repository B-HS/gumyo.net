import type { Element, ElementContent, Root, RootContent } from 'hast'
import rehypeParse from 'rehype-parse'
import { unified } from 'unified'
import { SKIP, visit } from 'unist-util-visit'

const PLACEHOLDER_TAG_NAME = 'raw-sibling'
const PLACEHOLDER_INDEX_ATTRIBUTE = 'index'
const TEXT_ONLY_TAG_PATTERN = /<\/?(?:iframe|noembed|noframes|plaintext|script|style|textarea|title|xmp)\b[^>]*>/gi

const parseHtmlFragment = (html: string) => unified().use(rehypeParse, { fragment: true }).parse(html)

const restoreSiblings = (tree: Root, siblings: readonly RootContent[]) => {
    visit(tree, 'element', (node, index, parent) => {
        if (node.tagName !== PLACEHOLDER_TAG_NAME || !parent || index === undefined) return
        const sibling = siblings[Number(node.properties[PLACEHOLDER_INDEX_ATTRIBUTE])]
        parent.children.splice(index, 1, ...(sibling ? [sibling] : []))
        return [SKIP, sibling ? index + 1 : index]
    })
    return tree.children
}

const isElementContent = (node: RootContent): node is ElementContent => node.type !== 'doctype'

const parseRawChildren = (children: readonly RootContent[]) => {
    const html = children
        .map((child, index) =>
            child.type === 'raw'
                ? child.value.replace(TEXT_ONLY_TAG_PATTERN, '')
                : `<${PLACEHOLDER_TAG_NAME} ${PLACEHOLDER_INDEX_ATTRIBUTE}="${index}"></${PLACEHOLDER_TAG_NAME}>`,
        )
        .join('')
    return restoreSiblings(parseHtmlFragment(html), children).filter(isElementContent)
}

/** Turns the HTML that was written inside Markdown into elements. The result is not safe until it is sanitized. */
export const rehypeParseRaw = () => (tree: Root) => {
    visit(tree, (node) => {
        if (node.type !== 'root' && node.type !== 'element') return
        const container: Root | Element = node
        if (container.children.some(({ type }) => type === 'raw')) container.children = parseRawChildren(container.children)
    })
}
