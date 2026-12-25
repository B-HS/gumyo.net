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
    type UniqueIdentifier,
} from '@dnd-kit/core'
import { SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { useTranslations } from 'next-intl'
import { useId, type FC, type PropsWithChildren } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { resolveReorder } from '@features/trip/sortable-rows/reorder'

const POINTER_ACTIVATION_DISTANCE = 4

export type SortableRowsProps = PropsWithChildren<{
    ids: string[]
    onReorder: (from: number, to: number) => void
    className?: string
}>

export const SortableRows: FC<SortableRowsProps> = ({ ids, onReorder, className, children }) => {
    const dndContextId = useId()
    const t = useTranslations('tripEditor.reorder')
    const sensors = useSensors(
        useSensor(PointerSensor, { activationConstraint: { distance: POINTER_ACTIVATION_DISTANCE } }),
        useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
    )

    const getPosition = (id: UniqueIdentifier) => ({ position: ids.indexOf(String(id)) + 1, total: ids.length })

    const announcements: Announcements = {
        onDragStart: ({ active }) => t('pickedUp', getPosition(active.id)),
        onDragOver: ({ over }) => (over ? t('moved', getPosition(over.id)) : undefined),
        onDragEnd: ({ active, over }) => t('dropped', getPosition((over ?? active).id)),
        onDragCancel: ({ active }) => t('cancelled', getPosition(active.id)),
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
            accessibility={{ announcements, screenReaderInstructions: { draggable: t('instructions') } }}
            onDragEnd={handleDragEnd}>
            <SortableContext items={ids} strategy={verticalListSortingStrategy}>
                <div className={cn('flex min-w-0 flex-col', className)}>{children}</div>
            </SortableContext>
        </DndContext>
    )
}
