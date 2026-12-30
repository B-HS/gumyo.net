'use client'

import { GripVertical } from 'lucide-react'
import type { ComponentProps, FC, ReactNode } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { useRowDrag } from '@widgets/memo/database-pane/row-drag-area.client'

type TableRowProps = Omit<ComponentProps<'tr'>, 'ref'> & {
    rowId: string
    index: number
    isFixed: boolean
    /** What stands before the cells. */
    head: ReactNode
}

/** The line is in the cells, because a row of a table has no place of its own for it. */
const LINE_CLASS = {
    before: '[&>td]:shadow-[inset_0_2px_0_0_var(--sp-foreground)]',
    after: '[&>td]:shadow-[inset_0_-2px_0_0_var(--sp-foreground)]',
} as const

/** A row of the table with the grip by which a mouse moves it. The menu of the row does the same without one. */
export const TableRow: FC<TableRowProps> = ({ rowId, index, isFixed, head, className, children, ...props }) => {
    const { setNodeRef, listeners, isDragging, side } = useRowDrag(rowId, index, isFixed)

    return (
        <tr
            {...props}
            ref={setNodeRef}
            data-row-id={rowId}
            className={cn('group/row', className, isDragging && 'opacity-40', side !== null && LINE_CLASS[side])}>
            <td
                role='gridcell'
                aria-colindex={1}
                className='relative h-9 border-e border-b border-border bg-background p-0 md:sticky md:start-0 md:z-10'>
                {head}
                {isFixed ? null : (
                    <span
                        aria-hidden='true'
                        data-slot='row-grip'
                        {...listeners}
                        className='absolute inset-y-0 start-0 flex w-2.5 cursor-grab items-center justify-center text-muted-foreground opacity-0 group-hover/row:opacity-100 hover:text-foreground pointer-coarse:hidden'>
                        <GripVertical className='size-3 shrink-0' />
                    </span>
                )}
            </td>
            {children}
        </tr>
    )
}
