'use client'

import type { FC, PropsWithChildren } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { usePageDrag } from '@features/memo/page-drag/use-page-drag'

type DraggedRowProps = PropsWithChildren<{ folder: MemoPage; isFixed: boolean }>

const SPOT_CLASS = {
    before: 'before:absolute before:inset-x-0 before:-top-px before:z-10 before:h-0.5 before:bg-foreground',
    inside: 'ring-1 ring-foreground ring-inset',
    after: 'after:absolute after:inset-x-0 after:-bottom-px after:z-10 after:h-0.5 after:bg-foreground',
} as const

/** A row of the tree that can be moved and that takes others. A line or a frame shows where they would go. */
export const DraggedRow: FC<DraggedRowProps> = ({ folder, isFixed, children }) => {
    const { setNodeRef, listeners, isDragged, spot } = usePageDrag({
        pageId: folder.id,
        movedIds: isFixed ? [] : [folder.id],
        isTarget: true,
    })

    return (
        <div
            ref={setNodeRef}
            {...listeners}
            role='none'
            data-spot={spot ?? undefined}
            className={cn('relative flex flex-col', spot !== null && SPOT_CLASS[spot], isDragged && 'opacity-40')}>
            {children}
        </div>
    )
}
