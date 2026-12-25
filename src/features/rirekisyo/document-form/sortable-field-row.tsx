'use client'

import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { GripVertical } from 'lucide-react'
import type { FC, PropsWithChildren } from 'react'
import { Button } from '@sharpening/core/components/button'
import { cn } from '@sharpening/core/lib/cn'
import { RIREKISYO_MESSAGES } from '@shared/rirekisyo/messages/ja'

type SortableFieldRowProps = PropsWithChildren<{ id: string; position: number }>

const { role, handle } = RIREKISYO_MESSAGES.form.sort

export const SortableFieldRow: FC<SortableFieldRowProps> = ({ id, position, children }) => {
    const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
        id,
        attributes: { roleDescription: role },
    })

    return (
        <div
            ref={setNodeRef}
            style={{ transform: CSS.Translate.toString(transform), transition }}
            className={cn('flex min-w-0 items-start gap-1', isDragging && 'relative z-20 opacity-50')}>
            <Button
                ref={setActivatorNodeRef}
                type='button'
                variant='ghost'
                size='icon-xs'
                aria-label={handle(position)}
                className='mt-1 cursor-grab touch-none text-muted-foreground hover:text-foreground'
                {...attributes}
                {...listeners}>
                <GripVertical aria-hidden='true' className='size-4' />
            </Button>
            <div className='min-w-0 flex-1'>{children}</div>
        </div>
    )
}
