'use client'

import {
    DndContext,
    type DraggableSyntheticListeners,
    DragOverlay,
    MouseSensor,
    pointerWithin,
    TouchSensor,
    useDraggable,
    useDroppable,
    useSensor,
    useSensors,
} from '@dnd-kit/core'
import { useCombinedRefs } from '@dnd-kit/utilities'
import { type FC, type PropsWithChildren, useId, useState } from 'react'
import { createRowSteps } from '@entities/memo/database/card-move'
import type { MemoSource } from '@entities/memo/database/database.schema'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { useMemoStore } from '@features/memo/memo-store/use-memo-store'
import { usePageName } from '@features/memo/memo-store/use-page-name'

type RowDragAreaProps = PropsWithChildren<{
    source: MemoSource
    /** In the order that they are shown in. */
    rows: readonly MemoPage[]
    /** The rows among which one can be moved: all of them, or the parts of the same row. */
    listNeighbors: (rowId: string) => readonly MemoPage[]
}>

const MOUSE_DISTANCE_PX = 4
const TOUCH_DELAY_MS = 250
const TOUCH_TOLERANCE_PX = 8
/** Nobody moves rows here with the keyboard, because the menu of a row does the same. */
const SILENCE = {
    onDragStart: () => undefined,
    onDragOver: () => undefined,
    onDragEnd: () => undefined,
    onDragCancel: () => undefined,
}

/** Lets the pointer change the order of rows. */
export const RowDragArea: FC<RowDragAreaProps> = ({ source, rows, listNeighbors, children }) => {
    const dndContextId = useId()
    const [draggedId, setDraggedId] = useState<string | null>(null)

    const store = useMemoStore()
    const getName = usePageName()
    const sensors = useSensors(
        useSensor(MouseSensor, { activationConstraint: { distance: MOUSE_DISTANCE_PX } }),
        useSensor(TouchSensor, { activationConstraint: { delay: TOUCH_DELAY_MS, tolerance: TOUCH_TOLERANCE_PX } }),
    )
    const dragged = rows.find(({ id }) => id === draggedId)

    return (
        <DndContext
            id={dndContextId}
            sensors={sensors}
            collisionDetection={pointerWithin}
            accessibility={{ announcements: SILENCE }}
            onDragStart={({ active }) => setDraggedId(`${active.id}`)}
            onDragCancel={() => setDraggedId(null)}
            onDragEnd={({ active, over }) => {
                setDraggedId(null)
                const steps = over === null ? [] : createRowSteps(source, listNeighbors(`${active.id}`), `${active.id}`, `${over.id}`)
                if (steps.length > 0) store.change(...steps)
            }}>
            {children}
            <DragOverlay dropAnimation={null}>
                {dragged === undefined ? null : (
                    <span className='flex w-fit max-w-64 border border-foreground bg-card px-2.5 py-2 text-xs font-medium'>
                        <span className='truncate leading-normal'>{getName(dragged)}</span>
                    </span>
                )}
            </DragOverlay>
        </DndContext>
    )
}

export type RowDrag = {
    setNodeRef: (element: HTMLElement | null) => void
    /** `undefined` where nobody can move rows. */
    listeners: DraggableSyntheticListeners
    isDragging: boolean
    /** Where the dragged row would go: before this one, or after it. */
    side: 'before' | 'after' | null
}

/** Makes a row one that can be moved and one that others can be put next to. */
export const useRowDrag = (id: string, index: number, isFixed: boolean): RowDrag => {
    const data = { index }
    const { setNodeRef: setDragRef, listeners, isDragging, active } = useDraggable({ id, data, disabled: isFixed })
    const { setNodeRef: setDropRef, isOver } = useDroppable({ id, data, disabled: isFixed })

    const setNodeRef = useCombinedRefs<HTMLElement | null>(setDragRef, setDropRef)

    const from: unknown = active?.data.current?.index
    const side = typeof from === 'number' && from < index ? 'after' : 'before'
    return {
        setNodeRef,
        listeners: isFixed ? undefined : listeners,
        isDragging,
        side: isOver && !isDragging ? side : null,
    }
}
