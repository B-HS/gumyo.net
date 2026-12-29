'use client'

import { ExternalLinkIcon, MailIcon } from 'lucide-react'
import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { EditableText } from '@features/web-resume/editable-text'

export type ResumeHeaderListProps = {
    type: 'text' | 'link' | 'mail'
    items: string[]
    labels: readonly string[]
    isFullWidth?: boolean
    edit?: { onItemCommit: (index: number, value: string) => void }
}

const LINK_ICON = { text: null, link: ExternalLinkIcon, mail: MailIcon } as const
const LINK_ICON_STROKE_WIDTH = 1.25
const LINK_CLASS = 'inline-flex items-center gap-0.75 text-blue-950'

/**
 * One line of the resume header. `labels` names the fields in the order of `items` while editing. Empty items are only shown while editing.
 */
export const ResumeHeaderList: FC<ResumeHeaderListProps> = ({ type, items, labels, isFullWidth = false, edit }) => {
    const shownItems = edit ? items : items.filter((item) => item !== '')
    const LinkIcon = LINK_ICON[type]
    const icon = LinkIcon ? <LinkIcon aria-hidden='true' className='size-3.75' strokeWidth={LINK_ICON_STROKE_WIDTH} /> : null

    const renderItem = (item: string, index: number) => {
        if (edit)
            return (
                <span className={cn('inline-flex items-center gap-0.75', icon && LINK_CLASS)}>
                    {icon}
                    <EditableText value={item} label={labels[index]} onCommit={(value) => edit.onItemCommit(index, value)} />
                </span>
            )
        if (!icon) return item

        return (
            <a target='_blank' rel='noopener noreferrer' href={type === 'mail' ? `mailto:${item}` : item} className={LINK_CLASS}>
                {icon}
                {item}
            </a>
        )
    }

    return (
        <ul data-slot='header-list' className={cn('flex items-center text-sm font-medium', isFullWidth && 'w-full')}>
            {shownItems.map((item, index) => (
                <li key={index} className='inline-flex items-center'>
                    {renderItem(item, index)}
                    {index < shownItems.length - 1 ? (
                        <span aria-hidden='true' className='px-1 text-muted-foreground'>
                            •
                        </span>
                    ) : null}
                </li>
            ))}
        </ul>
    )
}
