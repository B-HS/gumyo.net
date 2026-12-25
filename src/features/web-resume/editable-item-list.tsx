'use client'

import type { FC } from 'react'
import { formatLabel } from '@sharpening/core/lib/labels'
import { EditIconButton } from '@features/web-resume/edit-icon-button'
import { EditableText } from '@features/web-resume/editable-text'

export type EditableItemLabels = { item: string; add: string; remove: string }

export type EditableItemListProps = {
    items: string[]
    variant: 'badge' | 'text'
    labels: EditableItemLabels
    labelValues?: Readonly<Record<string, string | number>>
    edit?: { onItemsChange: (items: string[]) => void }
}

const VARIANT_CLASS = {
    badge: {
        list: 'flex items-center gap-1 text-xs text-primary/50 not-print:max-md:flex-wrap',
        item: 'inline-flex items-center gap-0.5 rounded-sm border border-secondary p-0.5 px-0.75 text-nowrap hover:bg-accent',
        addItem: 'inline-flex',
    },
    text: {
        list: 'flex flex-wrap items-center gap-x-3 gap-y-0.5 text-sm leading-6 text-foreground/75',
        item: 'inline-flex items-center gap-1',
        addItem: undefined,
    },
} as const

/**
 * Skills of a project (`badge`) or of a skill group (`text`). `item` and `remove` are templates that get the position as `{index}`.
 * `labelValues` fills the other placeholders of all three labels, so that the names of two lists on one page differ.
 */
export const EditableItemList: FC<EditableItemListProps> = ({ items, variant, labels, labelValues = {}, edit }) => (
    <ul data-slot='editable-item-list' className={VARIANT_CLASS[variant].list}>
        {items.map((item, index) => (
            <li key={index} className={VARIANT_CLASS[variant].item}>
                {edit ? (
                    <>
                        <EditableText
                            value={item}
                            label={formatLabel(labels.item, { ...labelValues, index: index + 1 })}
                            onCommit={(value) => edit.onItemsChange(items.with(index, value))}
                        />
                        <EditIconButton
                            action='remove'
                            label={formatLabel(labels.remove, { ...labelValues, index: index + 1 })}
                            onClick={() => edit.onItemsChange(items.toSpliced(index, 1))}
                        />
                    </>
                ) : (
                    item
                )}
            </li>
        ))}
        {edit ? (
            <li className={VARIANT_CLASS[variant].addItem}>
                <EditIconButton action='add' label={formatLabel(labels.add, labelValues)} onClick={() => edit.onItemsChange([...items, ''])} />
            </li>
        ) : null}
    </ul>
)
