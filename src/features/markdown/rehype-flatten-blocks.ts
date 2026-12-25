import type { Element, ElementContent, Root, RootContent } from 'hast'
import { visit } from 'unist-util-visit'
import { createAnchorMover } from '@features/markdown/create-anchor-mover'
import { CONTAINER_TAG_NAMES, hasBlock, hasContent } from '@features/markdown/hast-block'

type AnchorMover = ReturnType<typeof createAnchorMover>

const ANCHORLESS_TAG_NAMES = ['script', 'style', 'svg']

const isContainer = ({ tagName, properties }: Element) => CONTAINER_TAG_NAMES.includes(tagName) && !('dataFootnotes' in properties)

const readId = ({ properties: { id } }: Element) => (typeof id === 'string' && id ? [id] : [])

const listIds = (node: RootContent): string[] => {
    if (node.type !== 'element' || ANCHORLESS_TAG_NAMES.includes(node.tagName)) return []

    return [...readId(node), ...node.children.flatMap(listIds)]
}

const toBlocks = (nodes: RootContent[], moveAnchor: AnchorMover['moveAnchor']) => {
    const blocks: Element[] = []
    let line: ElementContent[] = []
    let waitingIds: string[] = []
    const addBlock = (block: Element) => {
        waitingIds.forEach((id) => moveAnchor(block, id))
        waitingIds = []
        blocks.push(block)
    }
    const closeLine = () => {
        if (line.some(hasContent)) addBlock({ type: 'element', tagName: 'p', properties: {}, children: line })
        else waitingIds.push(...line.flatMap(listIds))
        line = []
    }
    const addNodes = (children: RootContent[]) => {
        children.forEach((node) => {
            if (node.type === 'doctype') return
            if (node.type !== 'element' || !hasBlock(node)) {
                line.push(node)
                return
            }

            closeLine()
            if (!isContainer(node)) {
                addBlock(node)
                return
            }

            waitingIds.push(...readId(node))
            addNodes(node.children)
            closeLine()
        })
    }

    addNodes(nodes)
    closeLine()
    const lastBlock = blocks.at(-1)
    if (lastBlock) waitingIds.forEach((id) => moveAnchor(lastBlock, id))

    return blocks
}

/**
 * Takes the blocks of HTML written elsewhere out of their wrappers and puts loose text into paragraphs.
 * The body styles space only the direct children of the body, so nested wrappers would leave the blocks without gaps.
 * The id of a wrapper or of an empty anchor moves to the block that follows it.
 */
export const rehypeFlattenBlocks = () => (tree: Root) => {
    const { moveAnchor, redirectLinks } = createAnchorMover()

    visit(tree, 'element', (node) => {
        if (node.tagName === 'blockquote') node.children = toBlocks(node.children, moveAnchor)
    })
    tree.children = toBlocks(tree.children, moveAnchor)
    redirectLinks(tree)
}
