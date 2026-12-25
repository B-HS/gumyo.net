import type { Element, Root } from 'hast'
import { visit } from 'unist-util-visit'
import { readHashLinkTarget } from '@features/markdown/read-hash-link-target'

/**
 * Moves anchors of HTML written elsewhere to the element they stand for.
 * An element that has an id already keeps it, and `redirectLinks` points the links to the moved anchor at that id.
 */
export const createAnchorMover = () => {
    const idByMovedId = new Map<string, string>()

    return {
        moveAnchor: (target: Element, anchorId: string) => {
            const { id } = target.properties
            if (typeof id === 'string' && id) {
                idByMovedId.set(anchorId, id)
                return
            }

            target.properties = { ...target.properties, id: anchorId }
        },
        redirectLinks: (tree: Root) =>
            visit(tree, 'element', (node) => {
                const id = idByMovedId.get(readHashLinkTarget(node) ?? '')
                if (id === undefined) return

                node.properties = { ...node.properties, href: `#${encodeURIComponent(id)}` }
            }),
    }
}
