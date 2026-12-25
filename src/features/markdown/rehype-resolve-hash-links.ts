import type { Root } from 'hast'
import { visit } from 'unist-util-visit'
import { MARKDOWN_SANITIZE_SCHEMA } from '@features/markdown/markdown-sanitize-schema.constant'
import { readHashLinkTarget } from '@features/markdown/read-hash-link-target'

export const rehypeResolveHashLinks = () => (tree: Root) => {
    const clobberPrefix = MARKDOWN_SANITIZE_SCHEMA.clobberPrefix ?? ''
    const ids = new Set<string>()

    visit(tree, 'element', (node) => {
        if (typeof node.properties.id === 'string') ids.add(node.properties.id)
    })

    visit(tree, 'element', (node) => {
        const target = readHashLinkTarget(node)
        if (target === undefined || ids.has(target) || !ids.has(`${clobberPrefix}${target}`)) return

        node.properties = { ...node.properties, href: `#${clobberPrefix}${target}` }
    })
}
