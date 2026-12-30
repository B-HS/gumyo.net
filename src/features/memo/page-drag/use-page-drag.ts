'use client'

import { useDraggable, useDroppable } from '@dnd-kit/core'
import { useCombinedRefs } from '@dnd-kit/utilities'
import { useId } from 'react'
import { usePageDragState } from '@features/memo/page-drag/page-drag-context'

type PageDragOptions = {
    pageId: string
    /** What moves with the row. Without any it stays where it is. */
    movedIds: readonly string[]
    /** Whether pages can be put on the row or next to it. */
    isTarget: boolean
}

/** Makes a row one that the mouse can take to a folder, and one that others can be put on. A menu does the same for a finger and the keyboard. */
export const usePageDrag = ({ pageId, movedIds, isTarget }: PageDragOptions) => {
    /** One page can have more than one row. */
    const id = useId()
    const { draggedIds, target } = usePageDragState()
    const isFixed = movedIds.length === 0
    const { setNodeRef: setDragRef, listeners } = useDraggable({ id, data: { movedIds }, disabled: isFixed })
    const { setNodeRef: setDropRef } = useDroppable({ id, data: { pageId }, disabled: !isTarget })

    const setNodeRef = useCombinedRefs<HTMLElement | null>(setDragRef, setDropRef)

    return {
        setNodeRef,
        listeners: isFixed ? undefined : listeners,
        isDragged: draggedIds.includes(pageId),
        spot: isTarget && target?.pageId === pageId ? target.spot : null,
    }
}
