import type { Element, ElementContent, Root } from 'hast'
import { visit } from 'unist-util-visit'
import { TASK_ITEM_CLASS_NAME } from '@features/markdown/markdown-class-name.constant'
import { wrapLines } from '@features/markdown/wrap-lines'

const FINISHED_CLASS_NAMES = ['text-muted-foreground', 'line-through']
const UNSTRUCK_TAG_NAMES = ['img', 'ol', 'ul']

const isCheckedInput = (node: ElementContent) => node.type === 'element' && node.tagName === 'input' && node.properties.checked === true

const isFinishedTask = ({ tagName, properties: { className }, children }: Element) => {
    if (tagName !== 'li' || !Array.isArray(className) || !className.includes(TASK_ITEM_CLASS_NAME)) return false

    const lead = children.find((child) => child.type === 'element')
    return children.some(isCheckedInput) || (lead?.type === 'element' && lead.children.some(isCheckedInput))
}

/**
 * Strikes the text of finished tasks. Lists inside a finished task keep their own state.
 */
export const rehypeStrikeFinishedTasks = () => (tree: Root) => {
    visit(tree, 'element', (item) => {
        if (!isFinishedTask(item)) return

        item.children = wrapLines(item.children, {
            createWrapper: (children) => ({ type: 'element', tagName: 'span', properties: { className: [...FINISHED_CLASS_NAMES] }, children }),
            isKept: ({ tagName }) => UNSTRUCK_TAG_NAMES.includes(tagName),
        })
    })
}
