import type { Element, ElementContent, Root } from 'hast'
import { toString } from 'hast-util-to-string'
import { SKIP, visit } from 'unist-util-visit'
import { createAnchorMover } from '@features/markdown/create-anchor-mover'
import { HEADING_TAG_PATTERN } from '@features/markdown/heading-tag-pattern.constant'
import { TASK_ITEM_CLASS_NAME } from '@features/markdown/markdown-class-name.constant'
import { readHashLinkTarget } from '@features/markdown/read-hash-link-target'

const LETTER_OR_NUMBER_PATTERN = /[\p{L}\p{N}]/u
const WHITESPACE_PATTERN = /\s+/g
const LINE_BREAK = '\n'
const CODE_LINE_TAG_NAMES = ['div', 'li', 'p', 'tr']

const removeStyleSheets = (tree: Root) =>
    visit(tree, 'element', (node, index, parent) => {
        if (node.tagName !== 'style' || !parent || index === undefined) return

        parent.children.splice(index, 1)
        return [SKIP, index]
    })

const isHeadingLink = (node: Element) => readHashLinkTarget(node) !== undefined && !LETTER_OR_NUMBER_PATTERN.test(toString(node))

const turnAnchorNamesIntoIds = (tree: Root) => {
    const ids = new Set<unknown>()
    visit(tree, 'element', ({ properties: { id } }) => {
        ids.add(id)
    })

    visit(tree, 'element', (node) => {
        const { name, ...properties } = node.properties
        if (node.tagName !== 'a' || !name || properties.id || ids.has(name)) return

        node.properties = { ...properties, id: name }
        ids.add(name)
    })
}

const moveHeadingAnchors = (tree: Root) => {
    const { moveAnchor, redirectLinks } = createAnchorMover()

    visit(tree, 'element', (heading) => {
        if (!HEADING_TAG_PATTERN.test(heading.tagName)) return

        visit(heading, 'element', (node) => {
            const { id, ...properties } = node.properties
            if (node === heading || typeof id !== 'string' || !id) return

            node.properties = properties
            moveAnchor(heading, id)
        })
    })
    redirectLinks(tree)
}

const removeHeadingLinks = (tree: Root) =>
    visit(tree, 'element', (heading) => {
        if (!HEADING_TAG_PATTERN.test(heading.tagName)) return

        visit(heading, 'element', (node, index, parent) => {
            if (!parent || index === undefined || !isHeadingLink(node)) return

            parent.children.splice(index, 1)
            return [SKIP, index]
        })
    })

const breakCodeLines = (block: Element) => {
    let isLineOpen = false
    let isBreakDue = false

    const addText = (value: string): ElementContent[] => {
        const breaks = isBreakDue && !value.startsWith(LINE_BREAK) ? [LINE_BREAK] : []
        isBreakDue = false
        isLineOpen = !value.endsWith(LINE_BREAK)

        return [...breaks, value].map((text) => ({ type: 'text', value: text }))
    }
    const addNode = (node: ElementContent): ElementContent[] => {
        if (node.type === 'text' && node.value) return addText(node.value)
        if (node.type !== 'element') return []
        if (node.tagName === 'br') return addText(LINE_BREAK)

        const isLine = CODE_LINE_TAG_NAMES.includes(node.tagName)
        const breaks = isLine && isLineOpen ? addText(LINE_BREAK) : []
        node.children = node.children.flatMap(addNode)
        if (isLine) isBreakDue = isLineOpen

        return [...breaks, node]
    }

    block.children = block.children.flatMap(addNode)
}

const keepCodeLines = (tree: Root) =>
    visit(tree, 'element', (node) => {
        if (node.tagName === 'pre') breakCodeLines(node)
    })

const removeFormInputs = (tree: Root) => {
    const taskInputs = new Set<Element>()

    visit(tree, 'element', (item) => {
        const { className } = item.properties
        if (item.tagName !== 'li' || !Array.isArray(className) || !className.includes(TASK_ITEM_CLASS_NAME)) return

        visit(item, 'element', (node) => {
            if (node.tagName === 'input') taskInputs.add(node)
        })
    })

    visit(tree, 'element', (node, index, parent) => {
        if (node.tagName !== 'input' || !parent || index === undefined || taskInputs.has(node)) return

        parent.children.splice(index, 1)
        return [SKIP, index]
    })
}

const moveFigureCaptions = (tree: Root) => {
    visit(tree, 'element', (node) => {
        if (node.tagName === 'img') node.properties = { ...node.properties, title: undefined }
    })

    visit(tree, 'element', (figure) => {
        if (figure.tagName !== 'figure') return

        const images: Element[] = []
        const captions: Element[] = []
        let hasLink = false
        visit(figure, 'element', (node) => {
            if (node.tagName === 'img') images.push(node)
            if (node.tagName === 'figcaption') captions.push(node)
            if (node.tagName === 'a') hasLink = true
        })
        captions.forEach((node) => {
            node.tagName = 'div'
        })

        const [image] = images
        const [caption] = captions
        const text = toString(figure).trim()
        if (images.length !== 1 || captions.length !== 1 || hasLink || toString(caption).trim() !== text) return

        image.properties = { ...image.properties, title: text.replace(WHITESPACE_PATTERN, ' ') }
        caption.children = []
    })
}

/**
 * Prepares HTML written elsewhere for the body steps, while the class names that sanitizing drops are still there.
 * Removes the style sheets, heading links and form inputs of the source site, gives the anchors inside a heading to the heading, keeps the line breaks of code, and turns a plain `figcaption` into the `title` of its image.
 */
export const rehypeNormalizeSource = () => (tree: Root) => {
    removeStyleSheets(tree)
    turnAnchorNamesIntoIds(tree)
    moveHeadingAnchors(tree)
    removeHeadingLinks(tree)
    keepCodeLines(tree)
    removeFormInputs(tree)
    moveFigureCaptions(tree)
}
