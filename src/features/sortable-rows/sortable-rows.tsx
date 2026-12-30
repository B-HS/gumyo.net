'use client'

import {
    closestCenter,
    DndContext,
    KeyboardSensor,
    PointerSensor,
    useSensor,
    useSensors,
    type Announcements,
    type DragEndEvent,
    type Modifier,
    type UniqueIdentifier,
} from '@dnd-kit/core'
import { rectSortingStrategy, SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { useId, type FC, type PropsWithChildren } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { resolveReorder } from '@features/sortable-rows/reorder'

type RowPlace = { id: string; position: number; total: number }

/** Text for screen readers. The functions get the id of the moving row and its place in the list, counted from 1. */
export type SortableRowsLabels = { instructions: string } & Record<'pickedUp' | 'moved' | 'dropped' | 'cancelled', (place: RowPlace) => string>

export type SortableRowsProps = PropsWithChildren<{
    ids: string[]
    labels: SortableRowsLabels
    onReorder: (from: number, to: number) => void
    /** Whether the rows stand beside each other and wrap. Other rows move only up and down. */
    isGrid?: boolean
    className?: string
}>

const POINTER_ACTIVATION_DISTANCE = 4

const keepColumn: Modifier = ({ transform }) => ({ ...transform, x: 0 })
const COLUMN_MODIFIERS = [keepColumn]

/** List whose rows move by dragging or with the keyboard. Each row calls `useSortable` with its id. */
export const SortableRows: FC<SortableRowsProps> = ({ ids, labels, onReorder, isGrid = false, className, children }) => {
    const dndContextId = useId()
    const sensors = useSensors(
        useSensor(PointerSensor, { activationConstraint: { distance: POINTER_ACTIVATION_DISTANCE } }),
        useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
    )

    const getPlace = (id: UniqueIdentifier, targetId = id) => ({ id: String(id), position: ids.indexOf(String(targetId)) + 1, total: ids.length })

    const announcements: Announcements = {
        onDragStart: ({ active }) => labels.pickedUp(getPlace(active.id)),
        onDragOver: ({ active, over }) => (over ? labels.moved(getPlace(active.id, over.id)) : undefined),
        onDragEnd: ({ active, over }) => labels.dropped(getPlace(active.id, over?.id)),
        onDragCancel: ({ active }) => labels.cancelled(getPlace(active.id)),
    }

    const handleDragEnd = (event: DragEndEvent) => {
        const overId = event.over?.id
        if (overId === undefined) return
        const move = resolveReorder(ids, String(event.active.id), String(overId))
        if (move === null) return
        onReorder(move.from, move.to)
    }

    return (
        <DndContext
            id={dndContextId}
            sensors={sensors}
            collisionDetection={closestCenter}
            modifiers={isGrid ? undefined : COLUMN_MODIFIERS}
            accessibility={{ announcements, screenReaderInstructions: { draggable: labels.instructions } }}
            onDragEnd={handleDragEnd}>
            <SortableContext items={ids} strategy={isGrid ? rectSortingStrategy : verticalListSortingStrategy}>
                <div className={cn('flex min-w-0 flex-col', className)}>{children}</div>
            </SortableContext>
        </DndContext>
    )
}
