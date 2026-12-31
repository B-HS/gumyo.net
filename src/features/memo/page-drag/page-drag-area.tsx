'use client'

import {
    DndContext,
    type DragMoveEvent,
    DragOverlay,
    type DragStartEvent,
    type Modifier,
    MouseSensor,
    pointerWithin,
    useSensor,
    useSensors,
} from '@dnd-kit/core'
import { useTranslations } from 'next-intl'
import { type FC, type PropsWithChildren, useId, useState } from 'react'
import { canGoInto, findSpot, type PagePlacement, placeBeside } from '@entities/memo/page/page-placement'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'
import { usePageName } from '@features/memo/memo-store/use-page-name'
import { IDLE_DRAG, PageDragContext, type PageDragState } from '@features/memo/page-drag/page-drag-context'

type PageDragAreaProps = PropsWithChildren<{
    onFolderDrop: (moved: readonly MemoPage[], folder: MemoPage) => void
    onPlace: (placement: PagePlacement) => void
}>

const MOUSE_DISTANCE_PX = 6
const CURSOR_GAP_PX = 10
/** The browser still clicks what the button is let go on. */
const CLICK_AFTER_DRAG_MS = 50
const SILENCE = {
    onDragStart: () => undefined,
    onDragOver: () => undefined,
    onDragEnd: () => undefined,
    onDragCancel: () => undefined,
}

const preventClick = (event: MouseEvent) => event.preventDefault()
const holdClicks = () => window.addEventListener('click', preventClick, { capture: true })
const releaseClicks = () => window.setTimeout(() => window.removeEventListener('click', preventClick, { capture: true }), CLICK_AFTER_DRAG_MS)

/** Keeps the name beside the pointer, however long the row is that it was taken from. It also runs on the server, which knows no `MouseEvent`, so what is dragged is asked first. */
const followCursor: Modifier = ({ activatorEvent, draggingNodeRect, transform }) =>
    draggingNodeRect !== null && activatorEvent instanceof MouseEvent
        ? {
              ...transform,
              x: transform.x + activatorEvent.clientX - draggingNodeRect.left + CURSOR_GAP_PX,
              y: transform.y + activatorEvent.clientY - draggingNodeRect.top + CURSOR_GAP_PX,
          }
        : transform

const readMovedIds = (data: unknown): readonly string[] =>
    typeof data === 'object' && data !== null && 'movedIds' in data && Array.isArray(data.movedIds) ? data.movedIds : []

/** Lets the mouse take memos to a folder of the sidebar, and folders to another place of the tree. */
export const PageDragArea: FC<PageDragAreaProps> = ({ onFolderDrop, onPlace, children }) => {
    const id = useId()
    const [drag, setDrag] = useState<PageDragState>(IDLE_DRAG)

    const t = useTranslations('memo')
    const { pages } = useMemoState()
    const getName = usePageName()
    const sensors = useSensors(useSensor(MouseSensor, { activationConstraint: { distance: MOUSE_DISTANCE_PX } }))

    const listMoved = (ids: readonly string[]) => ids.flatMap((movedId) => pages.get(movedId) ?? [])
    const dragged = listMoved(drag.draggedIds)
    const [first] = dragged

    const findTarget = ({ over, activatorEvent, delta }: Pick<DragMoveEvent, 'over' | 'activatorEvent' | 'delta'>): PageDragState['target'] => {
        const pageId: unknown = over?.data.current?.pageId
        const page = typeof pageId === 'string' ? pages.get(pageId) : undefined
        if (over === null || page === undefined || first === undefined || !(activatorEvent instanceof MouseEvent)) return null
        const ratio = (activatorEvent.clientY + delta.y - over.rect.top) / over.rect.height
        const canInside = dragged.every((moved) => moved.parentId !== page.id && canGoInto(pages, moved, page.id))
        const canBeside = dragged.length === 1 && placeBeside(pages, first, page, 'before') !== null
        const spot = findSpot(ratio, canBeside, canInside)
        return spot === null ? null : { pageId: page.id, spot }
    }

    const handleStart = ({ active }: DragStartEvent) => {
        holdClicks()
        setDrag({ draggedIds: readMovedIds(active.data.current), target: null })
    }

    const handleMove = (event: DragMoveEvent) => {
        const target = findTarget(event)
        if (target?.pageId !== drag.target?.pageId || target?.spot !== drag.target?.spot) setDrag({ ...drag, target })
    }

    const finish = () => {
        releaseClicks()
        setDrag(IDLE_DRAG)
    }

    const handleEnd = () => {
        finish()
        const target = drag.target === null ? undefined : pages.get(drag.target.pageId)
        if (drag.target === null || target === undefined || first === undefined) return
        if (drag.target.spot === 'inside') return onFolderDrop(dragged, target)
        const placement = placeBeside(pages, first, target, drag.target.spot)
        if (placement !== null) onPlace(placement)
    }

    return (
        <DndContext
            id={id}
            sensors={sensors}
            collisionDetection={pointerWithin}
            accessibility={{ announcements: SILENCE }}
            onDragStart={handleStart}
            onDragMove={handleMove}
            onDragCancel={finish}
            onDragEnd={handleEnd}>
            <PageDragContext value={drag}>{children}</PageDragContext>
            <DragOverlay dropAnimation={null} modifiers={[followCursor]}>
                {first === undefined ? null : (
                    <span className='flex w-fit max-w-64 border border-foreground bg-card px-2.5 py-2 text-xs font-medium'>
                        <span className='truncate leading-normal'>
                            {dragged.length === 1 ? getName(first) : t('choice.count', { count: dragged.length })}
                        </span>
                    </span>
                )}
            </DragOverlay>
        </DndContext>
    )
}
