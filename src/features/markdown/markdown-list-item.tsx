import type { ComponentProps, FC } from 'react'
import type { Element } from 'hast'
import { TASK_ITEM_CLASS_NAME } from '@features/markdown/markdown-class-name.constant'

export type MarkdownListItemProps = ComponentProps<'li'> & { node?: Element }

export const MarkdownListItem: FC<MarkdownListItemProps> = ({ node, ...props }) => {
    const classNames = node?.properties.className
    const isTaskItem = Array.isArray(classNames) && classNames.includes(TASK_ITEM_CLASS_NAME)

    return <li {...props} className={isTaskItem ? 'relative -ms-5 list-none ps-6' : undefined} />
}
