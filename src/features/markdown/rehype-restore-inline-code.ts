import type { Element, ElementContent, Root, RootContent } from 'hast'
import { toString } from 'hast-util-to-string'
import { visit } from 'unist-util-visit'
import { CONTAINER_TAG_NAMES, hasBlock, hasContent } from '@features/markdown/hast-block'

const PHRASE_TAG_NAMES = ['a', 'b', 'dt', 'em', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'i', 'li', 'span', 'strong', 'summary', 'td', 'th']
const MAX_INLINE_LENGTH = 120
const LINE_BREAK_PATTERN = /[\r\n]/
const FINISHED_PATTERN = /[.。:：!！?？…]\s*$/
const JAPANESE_OPENER_PATTERN = /^(?:これ|それ|この|その|ここ|そこ|また|まず|なお|では|しかし|ただ|さらに|そして|もし|つまり|とはいえ)/
const CONTINUATION_PATTERN = /^(?:[\p{Ll}\p{P}\p{S}\p{Script=Hiragana}]|(?:은|는|이|가|을|를|와|과|의|에|에서|로|으로|도|만)(?=\s))/u

const isElement = (node: RootContent | undefined, tagName: string): node is Element => node?.type === 'element' && node.tagName === tagName

const isPlainPre = (node: RootContent): node is Element =>
    isElement(node, 'pre') && Object.keys(node.properties).length === 0 && node.children.every(({ type }) => type === 'text')

const isShortPre = (node: RootContent): node is Element => {
    if (!isPlainPre(node)) return false

    const code = toString(node).trim()
    return code !== '' && code.length <= MAX_INLINE_LENGTH && !LINE_BREAK_PATTERN.test(code)
}

const isLooseText = (node: RootContent | undefined): node is ElementContent =>
    node !== undefined && node.type !== 'doctype' && !hasBlock(node) && hasContent(node)

const isUnfinished = (node: RootContent) => !FINISHED_PATTERN.test(toString(node))

const continuesSentence = (node: RootContent) => {
    const text = toString(node).trimStart()
    return CONTINUATION_PATTERN.test(text) && !JAPANESE_OPENER_PATTERN.test(text)
}

const hasOnlyPlainPre = (tree: Root) => {
    let isPlain = true
    visit(tree, 'element', (node) => {
        if (node.tagName === 'code' || (node.tagName === 'pre' && !isPlainPre(node))) isPlain = false
    })
    return isPlain
}

const toInlineCode = (node: Element): Element => ({ ...node, tagName: 'code' })

const joinSentences = <Node extends RootContent>(nodes: Node[]) => {
    const joined: (Node | Element)[] = []
    let sentence: Element | undefined

    nodes.forEach((node, index) => {
        const isBlank = node.type === 'text' && !hasContent(node)
        const lastPart = sentence?.children.findLast(hasContent)

        if (isShortPre(node)) {
            const previous = joined.findLast((sibling) => sibling.type !== 'text' || hasContent(sibling))
            const next = nodes.slice(index + 1).find((sibling) => sibling.type !== 'text' || hasContent(sibling))
            const paragraph = sentence ?? (isElement(previous, 'p') ? previous : undefined)
            const isOpened = paragraph !== undefined && (!hasContent(paragraph) || isUnfinished(paragraph))
            const isFollowed = isLooseText(next) || (isElement(next, 'p') && continuesSentence(next))
            if (isOpened || isFollowed) {
                sentence = paragraph ?? { type: 'element', tagName: 'p', properties: {}, children: [] }
                if (!paragraph) joined.push(sentence)
                sentence.children.push(toInlineCode(node))
                return
            }
        }
        if (sentence && (isBlank || isLooseText(node))) {
            sentence.children.push(node)
            return
        }
        if (sentence && isElement(lastPart, 'code') && isElement(node, 'p') && continuesSentence(node)) {
            sentence.children.push(...node.children)
            return
        }

        if (!isBlank) sentence = undefined
        joined.push(node)
    })

    return joined
}

/**
 * Turns `pre` back into inline `code` in HTML whose extractor wrote every piece of code as `pre`, which breaks a sentence at each of its code words.
 * Leaves HTML alone that has a `code` element or a `pre` with attributes, because its author told the two apart.
 */
export const rehypeRestoreInlineCode = () => (tree: Root) => {
    if (!hasOnlyPlainPre(tree)) return

    visit(tree, 'element', (node) => {
        if (PHRASE_TAG_NAMES.includes(node.tagName)) node.children = node.children.map((child) => (isShortPre(child) ? toInlineCode(child) : child))
        if (CONTAINER_TAG_NAMES.includes(node.tagName) || node.tagName === 'blockquote') node.children = joinSentences(node.children)
    })
    tree.children = joinSentences(tree.children)
}
