'use client'

import {
    type Active,
    type Announcements,
    type CollisionDetection,
    type DragEndEvent,
    type DragStartEvent,
    MouseSensor,
    type Over,
    pointerWithin,
    TouchSensor,
    useSensor,
    useSensors,
} from '@dnd-kit/core'
import { useTranslations } from 'next-intl'
import { useRef, useState } from 'react'
import { useFolderTree } from '@entities/drive/drive.query'
import type { DriveItem } from '@entities/drive/drive.type'
import { getItemName } from '@entities/drive/drive.util'
import { canDropItems, readDraggedItems, readDropFolder } from '@features/storage/drag-item/drag-item'
import { useRelocateItems } from '@widgets/storage/item-actions/use-relocate-items'

const MOUSE_ACTIVATION = { distance: 8 }
const TOUCH_ACTIVATION = { delay: 200, tolerance: 5 }

/** Finds the place under the pointer. A place that is scrolled out of its list still has a position, so it counts only when it can be seen there. */
const findPlaceUnderPointer: CollisionDetection = (args) => {
    const { droppableContainers, pointerCoordinates } = args
    if (pointerCoordinates === null) return []

    const elements = document.elementsFromPoint(pointerCoordinates.x, pointerCoordinates.y)
    return pointerWithin({
        ...args,
        droppableContainers: droppableContainers.filter(({ node }) => node.current !== null && elements.includes(node.current)),
    })
}

/** Moves the dragged items to the folder they are dropped on. A place that cannot take them does nothing. */
export const useItemDrag = (userId: string) => {
    const isDraggingRef = useRef(false)
    const [draggedItems, setDraggedItems] = useState<readonly DriveItem[] | null>(null)
    const t = useTranslations()
    const { data: folders = [] } = useFolderTree(userId)
    const relocateItems = useRelocateItems(userId)
    const sensors = useSensors(
        useSensor(MouseSensor, { activationConstraint: MOUSE_ACTIVATION }),
        useSensor(TouchSensor, { activationConstraint: TOUCH_ACTIVATION }),
    )

    const getLabel = (items: readonly DriveItem[]) => (items.length === 1 ? getItemName(items[0]) : t('selectedCount', { count: items.length }))

    const readLabel = ({ data }: Active) => getLabel(readDraggedItems(data.current) ?? [])

    const readDrop = ({ active, over }: { active: Active; over: Over | null }) => {
        const items = readDraggedItems(active.data.current)
        const target = readDropFolder(over?.data.current)
        return items !== null && target !== null && canDropItems(items, target.folderId, folders) ? { items, folderId: target.folderId } : null
    }

    const announcements: Announcements = {
        onDragStart: ({ active }) => t('dragStarted', { name: readLabel(active) }),
        onDragOver: (event) => {
            const drop = readDrop(event)
            if (drop === null) return undefined
            return t('dragOver', { folder: folders.find(({ id }) => id === drop.folderId)?.name ?? t('ui.home') })
        },
        onDragEnd: (event) => (readDrop(event) === null ? t('dragCanceled') : t('dragEnded', { name: readLabel(event.active) })),
        onDragCancel: () => t('dragCanceled'),
    }

    const finishDrag = () => {
        setDraggedItems(null)
        setTimeout(() => {
            isDraggingRef.current = false
        })
    }

    const handleDragStart = ({ active }: DragStartEvent) => {
        isDraggingRef.current = true
        setDraggedItems(readDraggedItems(active.data.current))
    }

    const handleDragEnd = (event: DragEndEvent) => {
        finishDrag()
        const drop = readDrop(event)
        if (drop !== null) void relocateItems(drop.items, drop.folderId)
    }

    return {
        dragLabel: draggedItems === null ? null : getLabel(draggedItems),
        /** Stays `true` until the key press that canceled the drag has reached every listener. */
        readIsDragging: () => isDraggingRef.current,
        contextProps: {
            sensors,
            collisionDetection: findPlaceUnderPointer,
            accessibility: { announcements, screenReaderInstructions: { draggable: t('dragInstructions') } },
            onDragStart: handleDragStart,
            onDragEnd: handleDragEnd,
            onDragCancel: finishDrag,
        },
    }
}
