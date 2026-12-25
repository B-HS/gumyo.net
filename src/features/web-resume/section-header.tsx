'use client'

import type { FC } from 'react'
import { Separator } from '@sharpening/core/components/separator'
import { formatLabel } from '@sharpening/core/lib/labels'
import { EditIconButton } from '@features/web-resume/edit-icon-button'
import { EditableText } from '@features/web-resume/editable-text'

export type SectionHeaderLabels = { title: string; remove: string }

export type SectionHeaderProps = {
    title: string
    titleId?: string
    labels: SectionHeaderLabels
    edit?: { onTitleChange: (value: string) => void; onRemove?: () => void }
}

/**
 * Title of a resume section. The labels are templates that get the shown title as `{title}`.
 */
export const SectionHeader: FC<SectionHeaderProps> = ({ title, titleId, labels, edit }) => (
    <div data-slot='section-header'>
        <h2 id={titleId} className='px-1.5 pt-1.75 text-lg font-extrabold'>
            {edit ? <EditableText value={title} label={formatLabel(labels.title, { title })} onCommit={edit.onTitleChange} /> : title}
            {edit?.onRemove ? (
                <EditIconButton action='remove' label={formatLabel(labels.remove, { title })} onClick={edit.onRemove} className='ms-2' />
            ) : null}
        </h2>
        <Separator />
    </div>
)
