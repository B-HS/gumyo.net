import type { Element, Nodes, Root } from 'hast'
import { SKIP, visit } from 'unist-util-visit'

type ImageElement = Element & { tagName: 'img' }

const INLINE_TAG_NAMES = [
    'a',
    'b',
    'code',
    'del',
    'em',
    'i',
    'img',
    'ins',
    'kbd',
    'q',
    's',
    'samp',
    'span',
    'strike',
    'strong',
    'sub',
    'sup',
    'tt',
    'var',
]

const isImage = (node: Nodes): node is ImageElement => node.type === 'element' && node.tagName === 'img'

const isBlank = (node: Nodes) => node.type !== 'element' && (node.type !== 'text' || !node.value.trim())

const isEmptyInline = (node: Nodes): boolean =>
    node.type === 'element' &&
    !isImage(node) &&
    INLINE_TAG_NAMES.includes(node.tagName) &&
    node.children.every((child) => isBlank(child) || isEmptyInline(child))

const isLineBoundary = (node: Nodes) => node.type === 'element' && !INLINE_TAG_NAMES.includes(node.tagName)

const listImages = (node: Nodes): ImageElement[] => {
    if (isImage(node)) return [node]
    if (node.type !== 'element' || node.tagName !== 'a') return []

    return node.children.every((child) => isImage(child) || isBlank(child)) ? node.children.filter(isImage) : []
}

const hasOnlyImages = (siblings: Nodes[]) => {
    const boundaryIndex = siblings.findIndex(isLineBoundary)
    const line = boundaryIndex < 0 ? siblings : siblings.slice(0, boundaryIndex)

    return line.every((node) => isBlank(node) || isEmptyInline(node) || listImages(node).length > 0)
}

/**
 * Takes images out of paragraphs that hold nothing else and marks how each image sits in the text.
 * `dataBlock` is an image drawn as its own block, `dataFramed` one that has a line of a paragraph for itself. An image without a mark shares its line with text.
 */
export const rehypeUnwrapImages = () => (tree: Root) => {
    visit(tree, 'element', (node, index, parent) => {
        if (node.tagName !== 'p' || !parent || index === undefined) return

        const images = node.children.filter(isImage)
        const isImageParagraph = node.children.every(
            (child) => isImage(child) || isBlank(child) || (child.type === 'element' && child.tagName === 'br'),
        )
        if (images.length === 0 || !isImageParagraph) return

        images.forEach((image) => {
            image.properties = { ...image.properties, dataBlock: true }
        })
        parent.children.splice(index, 1, ...images)

        return [SKIP, index + images.length]
    })

    visit(tree, (parent) => {
        if (!('children' in parent)) return

        const siblings: Nodes[] = parent.children
        siblings.forEach((node, index) => {
            const images = listImages(node)
            if (images.length === 0 || !hasOnlyImages(siblings.slice(0, index).reverse()) || !hasOnlyImages(siblings.slice(index + 1))) return

            images.forEach((image) => {
                image.properties = { ...image.properties, dataFramed: true }
            })
        })
    })
}
