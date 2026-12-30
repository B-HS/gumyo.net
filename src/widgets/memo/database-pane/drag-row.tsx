'use client'

import type { ComponentProps, FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { useRowDrag } from '@widgets/memo/database-pane/row-drag-area.client'

type DragRowProps = Omit<ComponentProps<'li'>, 'ref'> & {
    rowId: string
    index: number
    isFixed: boolean
    /** Whether the rows stand side by side, so that the line between them goes down. */
    isSideways?: boolean
}

const LINE_CLASS = {
    down: {
        before: 'before:absolute before:inset-x-0 before:-top-px before:z-10 before:h-0.5 before:bg-foreground',
        after: 'before:absolute before:inset-x-0 before:-bottom-px before:z-10 before:h-0.5 before:bg-foreground',
    },
    sideways: {
        before: 'before:absolute before:inset-y-0 before:-start-2 before:w-0.5 before:bg-foreground',
        after: 'before:absolute before:inset-y-0 before:-end-2 before:w-0.5 before:bg-foreground',
    },
} as const

/** A row of a list or a gallery that can be put somewhere else as a whole. */
export const DragRow: FC<DragRowProps> = ({ rowId, index, isFixed, isSideways = false, className, ...props }) => {
    const { setNodeRef, listeners, isDragging, side } = useRowDrag(rowId, index, isFixed)

    return (
        <li
            {...props}
            {...listeners}
            ref={setNodeRef}
            className={cn('relative', isDragging && 'opacity-40', side !== null && LINE_CLASS[isSideways ? 'sideways' : 'down'][side], className)}
        />
    )
}
