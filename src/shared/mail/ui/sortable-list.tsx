'use client'

import {
    closestCenter,
    DndContext,
    KeyboardSensor,
    MouseSensor,
    TouchSensor,
    useSensor,
    useSensors,
    type Announcements,
    type DragEndEvent,
    type DraggableAttributes,
    type DraggableSyntheticListeners,
    type Modifier,
    type UniqueIdentifier,
} from '@dnd-kit/core'
import { arrayMove, SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react'

const POINTER_ACTIVATION_DISTANCE_PX = 4
const TOUCH_ACTIVATION_DISTANCE_PX = 4
const DRAGGING_Z_INDEX = 1
const MOVE_UP_STEP = -1
const MOVE_DOWN_STEP = 1

type SortableListEntry = { id: number }

type SortableListAnnouncementContext = {
    id: number
    position: number
    total: number
}

type SortableListAnnouncementFormatter = (context: SortableListAnnouncementContext) => string

export type SortableListAnnouncements = {
    instructions: string
    onPickUp: SortableListAnnouncementFormatter
    onMove: SortableListAnnouncementFormatter
    onDrop: SortableListAnnouncementFormatter
    onCancel: SortableListAnnouncementFormatter
}

export type SortableListHandleProps = Pick<DraggableAttributes, 'aria-describedby' | 'aria-disabled' | 'aria-pressed'> & {
    ref: (node: HTMLElement | null) => void
    listeners: DraggableSyntheticListeners
    onKeyDownCapture: (event: KeyboardEvent<HTMLElement>) => void
}

export type SortableListItemState = {
    itemProps: {
        'ref': (node: HTMLElement | null) => void
        'style': CSSProperties
        'data-dragging': 'true' | undefined
    }
    handleProps: SortableListHandleProps
    isDragging: boolean
    position: number
    total: number
}

type SortableListProps<TItem extends SortableListEntry> = {
    items: TItem[]
    onReorder: (orderedIds: number[]) => void
    announcements: SortableListAnnouncements
    renderItem: (item: TItem, state: SortableListItemState) => ReactNode
    as?: 'div' | 'ul' | 'ol'
    className?: string
    label?: string
}

type SortableListRowProps<TItem extends SortableListEntry> = {
    item: TItem
    position: number
    total: number
    renderItem: (item: TItem, state: SortableListItemState) => ReactNode
    onMoveBy: (id: number, step: number) => void
    onRegisterHandle: (id: number, node: HTMLElement | null) => void
}

type PendingOrder = {
    baseKey: string
    ids: number[]
}

const restrictToVerticalAxis: Modifier = ({ transform }) => ({ ...transform, x: 0 })

const SORTABLE_LIST_MODIFIERS = [restrictToVerticalAxis]

const readKeyboardStep = (event: KeyboardEvent<HTMLElement>) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return 0
    if (event.key === 'ArrowUp') return MOVE_UP_STEP
    if (event.key === 'ArrowDown') return MOVE_DOWN_STEP
    return 0
}

const sortByIds = <TItem extends SortableListEntry>(items: TItem[], ids: number[]) => {
    const rank = new Map(ids.map((id, index) => [id, index]))
    return [...items].sort((a, b) => (rank.get(a.id) ?? ids.length) - (rank.get(b.id) ?? ids.length))
}

const SortableListRow = <TItem extends SortableListEntry>({
    item,
    position,
    total,
    renderItem,
    onMoveBy,
    onRegisterHandle,
}: SortableListRowProps<TItem>) => {
    const { active, attributes, isDragging, listeners, setActivatorNodeRef, setNodeRef, transform, transition } = useSortable({ id: item.id })

    const handleHandleRef = (node: HTMLElement | null) => {
        setActivatorNodeRef(node)
        onRegisterHandle(item.id, node)
    }

    const handleKeyDownCapture = (event: KeyboardEvent<HTMLElement>) => {
        const step = readKeyboardStep(event)
        if (step === 0 || active) return
        event.preventDefault()
        onMoveBy(item.id, step)
    }

    return renderItem(item, {
        itemProps: {
            'ref': setNodeRef,
            'style': {
                transform: CSS.Translate.toString(transform),
                transition,
                position: isDragging ? 'relative' : undefined,
                zIndex: isDragging ? DRAGGING_Z_INDEX : undefined,
            },
            'data-dragging': isDragging ? 'true' : undefined,
        },
        handleProps: {
            'ref': handleHandleRef,
            listeners,
            'onKeyDownCapture': handleKeyDownCapture,
            'aria-describedby': attributes['aria-describedby'],
            'aria-disabled': attributes['aria-disabled'],
            'aria-pressed': attributes['aria-pressed'],
        },
        isDragging,
        position,
        total,
    })
}

export const SortableList = <TItem extends SortableListEntry>({
    items,
    onReorder,
    announcements,
    renderItem,
    as = 'div',
    className,
    label,
}: SortableListProps<TItem>) => {
    const handleNodesRef = useRef<Map<number, HTMLElement>>(new Map())
    const focusRequestRef = useRef<number | null>(null)
    const [pendingOrder, setPendingOrder] = useState<PendingOrder | null>(null)
    const [liveMessage, setLiveMessage] = useState('')

    const dndContextId = useId()
    const itemsKey = items.map((item) => item.id).join(',')
    const isPendingOrderCurrent = pendingOrder !== null && pendingOrder.baseKey === itemsKey
    if (pendingOrder !== null && !isPendingOrderCurrent) {
        setPendingOrder(null)
    }
    const orderedItems = isPendingOrderCurrent ? sortByIds(items, pendingOrder.ids) : items
    const orderedIds = orderedItems.map((item) => item.id)
    const total = orderedIds.length
    const Container = as

    const commitOrder = (nextIds: number[]) => {
        setPendingOrder({ baseKey: itemsKey, ids: nextIds })
        onReorder(nextIds)
    }

    const handleMoveBy = (id: number, step: number) => {
        const from = orderedIds.indexOf(id)
        const to = from + step
        if (from < 0 || to < 0 || to >= total) return
        focusRequestRef.current = id
        commitOrder(arrayMove(orderedIds, from, to))
        setLiveMessage(announcements.onMove({ id, position: to + 1, total }))
    }

    const handleRegisterHandle = (id: number, node: HTMLElement | null) => {
        if (node) {
            handleNodesRef.current.set(id, node)
            return
        }
        handleNodesRef.current.delete(id)
    }

    const handleDragEnd = ({ active, over }: DragEndEvent) => {
        if (!over || active.id === over.id) return
        const from = orderedIds.findIndex((id) => id === active.id)
        const to = orderedIds.findIndex((id) => id === over.id)
        if (from < 0 || to < 0) return
        commitOrder(arrayMove(orderedIds, from, to))
    }

    const announce = (format: SortableListAnnouncementFormatter, activeId: UniqueIdentifier, targetId: UniqueIdentifier) => {
        const id = orderedIds.find((candidate) => candidate === activeId)
        const index = orderedIds.findIndex((candidate) => candidate === targetId)
        if (id === undefined || index < 0) return undefined
        return format({ id, position: index + 1, total })
    }

    const dndAnnouncements: Announcements = {
        onDragStart: ({ active }) => announce(announcements.onPickUp, active.id, active.id),
        onDragOver: ({ active, over }) => (over ? announce(announcements.onMove, active.id, over.id) : undefined),
        onDragEnd: ({ active, over }) => {
            if (!over) return announce(announcements.onCancel, active.id, active.id)
            return announce(announcements.onDrop, active.id, over.id)
        },
        onDragCancel: ({ active }) => announce(announcements.onCancel, active.id, active.id),
    }

    useEffect(() => {
        const id = focusRequestRef.current
        if (id === null) return
        focusRequestRef.current = null
        const node = handleNodesRef.current.get(id)
        if (node && node !== document.activeElement) node.focus()
    })

    const sensors = useSensors(
        useSensor(MouseSensor, { activationConstraint: { distance: POINTER_ACTIVATION_DISTANCE_PX } }),
        useSensor(TouchSensor, { activationConstraint: { distance: TOUCH_ACTIVATION_DISTANCE_PX } }),
        useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
    )

    return (
        <DndContext
            id={dndContextId}
            sensors={sensors}
            collisionDetection={closestCenter}
            modifiers={SORTABLE_LIST_MODIFIERS}
            accessibility={{ announcements: dndAnnouncements, screenReaderInstructions: { draggable: announcements.instructions } }}
            onDragEnd={handleDragEnd}>
            <SortableContext items={orderedIds} strategy={verticalListSortingStrategy}>
                <Container aria-label={label} className={className}>
                    {orderedItems.map((item, index) => (
                        <SortableListRow
                            key={item.id}
                            item={item}
                            position={index + 1}
                            total={total}
                            renderItem={renderItem}
                            onMoveBy={handleMoveBy}
                            onRegisterHandle={handleRegisterHandle}
                        />
                    ))}
                </Container>
            </SortableContext>
            <div aria-live='polite' aria-atomic='true' className='sr-only'>
                {liveMessage}
            </div>
        </DndContext>
    )
}
