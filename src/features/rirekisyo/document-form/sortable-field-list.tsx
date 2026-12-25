'use client'

import { Plus } from 'lucide-react'
import { type FC, type ReactNode, useId } from 'react'
import { Button } from '@sharpening/core/components/button'
import { SortableFieldRow } from '@features/rirekisyo/document-form/sortable-field-row'
import { SortableRows } from '@features/sortable-rows/sortable-rows'
import { RIREKISYO_MESSAGES } from '@shared/rirekisyo/messages/ja'

type SortableFieldListProps = {
    label: string
    addLabel: string
    rowKeys: string[]
    renderRow: (index: number) => ReactNode
    onAdd: () => void
    onMove: (from: number, to: number) => void
}

const { announcements } = RIREKISYO_MESSAGES.form.sort

/** Rows of a list in the form, with the button that adds one below them. */
export const SortableFieldList: FC<SortableFieldListProps> = ({ label, addLabel, rowKeys, renderRow, onAdd, onMove }) => {
    const labelId = useId()

    return (
        <div data-slot='field-list' role='group' aria-labelledby={labelId} className='flex flex-col gap-2'>
            <span id={labelId} className='text-xs leading-4 font-medium'>
                {label}
            </span>
            <SortableRows ids={rowKeys} labels={announcements} className='gap-3' onReorder={onMove}>
                {rowKeys.map((rowKey, index) => (
                    <SortableFieldRow key={rowKey} id={rowKey} position={index + 1}>
                        {renderRow(index)}
                    </SortableFieldRow>
                ))}
            </SortableRows>
            <Button data-slot='field-list-add' type='button' variant='outline' size='sm' className='w-full border-dashed' onClick={onAdd}>
                <Plus aria-hidden='true' />
                {addLabel}
            </Button>
        </div>
    )
}
