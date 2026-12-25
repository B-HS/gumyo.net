import type { Root } from 'hast'
import { visit } from 'unist-util-visit'
import { HEADING_TAG_PATTERN } from '@features/markdown/heading-tag-pattern.constant'

const DEEPEST_HEADING_LEVEL = 6

export const rehypeDemoteHeadings = () => (tree: Root) => {
    visit(tree, 'element', (node) => {
        const sourceLevel = Number(HEADING_TAG_PATTERN.exec(node.tagName)?.[1])
        if (!sourceLevel) return

        node.tagName = `h${Math.min(sourceLevel + 1, DEEPEST_HEADING_LEVEL)}`
        node.properties = { ...node.properties, dataLevel: sourceLevel }
    })
}
