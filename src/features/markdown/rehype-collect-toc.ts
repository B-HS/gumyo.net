import type { Element, Root, RootContent } from 'hast'
import { toString } from 'hast-util-to-string'
import { HEADING_TAG_PATTERN } from '@features/markdown/heading-tag-pattern.constant'
import type { TocItem } from '@features/markdown/toc.type'

type RehypeCollectTocOptions = { onCollect: (toc: TocItem[]) => void }

const collectHeadings = (node: Root | RootContent): Element[] => {
    if (node.type === 'element' && HEADING_TAG_PATTERN.test(node.tagName)) return [node]
    if (node.type !== 'element' && node.type !== 'root') return []

    return node.children.flatMap(collectHeadings)
}

export const rehypeCollectToc =
    ({ onCollect }: RehypeCollectTocOptions) =>
    (tree: Root) => {
        onCollect(
            collectHeadings(tree).flatMap((heading) => {
                const { id } = heading.properties
                const text = toString(heading).trim()
                if (typeof id !== 'string' || !id || !text) return []

                return [{ id, text, level: Number(HEADING_TAG_PATTERN.exec(heading.tagName)?.[1]) }]
            }),
        )
    }
