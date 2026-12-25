import type { Root } from 'hast'
import { visit } from 'unist-util-visit'
import { TABLE_WRAPPER_CLASS_NAME } from '@features/markdown/markdown-class-name.constant'

export const rehypeWrapTables = () => (tree: Root) => {
    visit(tree, 'element', (node, index, parent) => {
        if (node.tagName !== 'table' || !parent || index === undefined) return

        parent.children[index] = {
            type: 'element',
            tagName: 'div',
            properties: { className: [TABLE_WRAPPER_CLASS_NAME] },
            children: [node],
        }
    })
}
