'use client'

import type { FC, PropsWithChildren } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { SortableHandle } from '@features/sortable-rows/sortable-handle'
import { useSortableRow } from '@features/sortable-rows/use-sortable-row'
import { RIREKISYO_MESSAGES } from '@shared/rirekisyo/messages/ja'

type SortableFieldRowProps = PropsWithChildren<{ id: string; position: number }>

const { role, handle } = RIREKISYO_MESSAGES.form.sort

export const SortableFieldRow: FC<SortableFieldRowProps> = ({ id, position, children }) => {
    const { rowProps, handleProps, isDragging } = useSortableRow(id, role)

    return (
        <div {...rowProps} className={cn('flex min-w-0 items-start gap-1', isDragging && 'relative z-20 opacity-50')}>
            <SortableHandle label={handle(position)} className='mt-1 hover:text-foreground [&_svg]:size-4' {...handleProps} />
            <div className='min-w-0 flex-1'>{children}</div>
        </div>
    )
}
