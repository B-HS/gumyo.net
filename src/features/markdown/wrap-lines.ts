import type { Element, ElementContent } from 'hast'
import { hasBlock, hasContent } from '@features/markdown/hast-block'

type WrapLinesOptions = { createWrapper: (line: ElementContent[]) => Element; isKept: (node: Element) => boolean }

const UNWRAPPED_TAG_NAMES = ['hr', 'pre']
const BLOCK_PART_TAG_NAMES = ['caption', 'col', 'colgroup', 'dd', 'dt', 'li', 'summary', 'tbody', 'td', 'tfoot', 'th', 'thead', 'tr']

export const isBlockPart = ({ tagName }: Element) => BLOCK_PART_TAG_NAMES.includes(tagName)

/**
 * Wraps every line of text inside the blocks of `nodes`, so that an inline element never ends up around a block.
 * @param options - `createWrapper`: element put around one line, `isKept`: elements that stay as they are, outside of any wrapper
 */
export const wrapLines = (nodes: ElementContent[], options: WrapLinesOptions): ElementContent[] => {
    const wrapped: ElementContent[] = []
    let line: ElementContent[] = []
    const closeLine = () => {
        wrapped.push(...(line.some(hasContent) ? [options.createWrapper(line)] : line))
        line = []
    }

    nodes.forEach((node) => {
        const isKept = node.type === 'element' && (UNWRAPPED_TAG_NAMES.includes(node.tagName) || options.isKept(node))
        if (node.type !== 'element' || (!isKept && !isBlockPart(node) && !hasBlock(node))) {
            line.push(node)
            return
        }

        closeLine()
        if (!isKept) node.children = wrapLines(node.children, options)
        wrapped.push(node)
    })
    closeLine()

    return wrapped
}
