'use client'

import type { Editor } from '@tiptap/core'
import { ArrowDown, ArrowUp, Copy, Database, GripVertical, MessageSquarePlus, Repeat2, Trash2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, type PointerEvent, type RefObject, useEffect, useRef, useState } from 'react'
import { Button } from '@sharpening/core/components/button'
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@sharpening/core/components/dropdown-menu'
import { cn } from '@sharpening/core/lib/cn'
import type { ThreadPlace } from '@entities/memo/comment/comment.schema'
import {
    canSyncUnit,
    type DropSide,
    duplicateUnit,
    findConvertible,
    findNeighbor,
    findUnitAt,
    listUnits,
    moveUnit,
    removeUnit,
    syncUnit,
} from '@features/memo/body-editor/block-units'
import { useStructureCommands } from '@features/memo/database/use-structure-commands'
import { useSyncedPlace } from '@features/memo/synced-block/synced-place'

type BlockHandleProps = {
    editor: Editor
    frameRef: RefObject<HTMLDivElement | null>
    onCommentRequest?: (place: ThreadPlace) => void
}

type Place = { pos: number; left: number; top: number }
type Drop = { pos: number; side: DropSide; left: number; top: number; width: number }

const DRAG_START_PX = 4
const HANDLE_WIDTH_PX = 24
const HANDLE_HEIGHT_PX = 24
const MOUSE = 'mouse'

const getElement = (editor: Editor, pos: number) => {
    const element = editor.view.nodeDOM(pos)
    return element instanceof HTMLElement ? element : null
}

/** Moves, copies or removes the block under the mouse. It can be dragged, and a press opens its menu. Fingers have the bar above the keyboard instead. */
export const BlockHandle: FC<BlockHandleProps> = ({ editor, frameRef, onCommentRequest }) => {
    const dragRef = useRef<{ startY: number; isMoving: boolean } | null>(null)
    const [place, setPlace] = useState<Place | null>(null)
    const [drop, setDrop] = useState<Drop | null>(null)
    const [isOpen, setIsOpen] = useState(false)

    const t = useTranslations('memo')
    const memo = useSyncedPlace()
    const { convertBlock } = useStructureCommands()

    const findPlace = (clientX: number, clientY: number): Place | null => {
        const frame = frameRef.current?.getBoundingClientRect()
        if (frame === undefined) return null
        const found = editor.view.posAtCoords({ left: Math.max(clientX, frame.left + 1), top: clientY })
        if (found === null) return null
        const unit = findUnitAt(editor.state.doc.resolve(found.inside >= 0 ? Math.max(found.pos, found.inside) : found.pos))
        const node = unit === null && found.inside >= 0 ? { pos: found.inside } : unit
        const element = node === null ? null : getElement(editor, node.pos)
        if (node === null || element === null) return null

        const rect = element.getBoundingClientRect()
        const line = element.querySelector('p, h2, h3, h4, h5, pre, th, td')?.getBoundingClientRect() ?? rect
        const lineHeight = Math.min(line.height, HANDLE_HEIGHT_PX * 1.5)
        return { pos: node.pos, left: rect.left - frame.left - HANDLE_WIDTH_PX, top: line.top - frame.top + (lineHeight - HANDLE_HEIGHT_PX) / 2 }
    }

    const findDrop = (clientY: number): Drop | null => {
        const frame = frameRef.current?.getBoundingClientRect()
        if (frame === undefined || place === null) return null
        const candidates = listUnits(editor.state.doc).flatMap(({ pos }) => {
            const rect = getElement(editor, pos)?.getBoundingClientRect()
            if (rect === undefined || rect.height === 0) return []
            const edges: readonly { side: DropSide; y: number }[] = [
                { side: 'before', y: rect.top },
                { side: 'after', y: rect.bottom },
            ]
            return edges.map(({ side, y }) => ({
                pos,
                side,
                left: rect.left - frame.left,
                top: y - frame.top,
                width: rect.width,
                distance: Math.abs(y - clientY),
            }))
        })
        return candidates.toSorted((a, b) => a.distance - b.distance)[0] ?? null
    }

    const handlePointerDown = (event: PointerEvent<HTMLButtonElement>) => {
        if (event.button !== 0) return
        event.preventDefault()
        dragRef.current = { startY: event.clientY, isMoving: false }
        event.currentTarget.setPointerCapture(event.pointerId)
    }

    const handlePointerMove = (event: PointerEvent<HTMLButtonElement>) => {
        const drag = dragRef.current
        if (drag === null || (!drag.isMoving && Math.abs(event.clientY - drag.startY) < DRAG_START_PX)) return
        drag.isMoving = true
        setDrop(findDrop(event.clientY))
    }

    const handlePointerUp = () => {
        if (dragRef.current?.isMoving === true && drop !== null && place !== null) {
            const { tr } = editor.state
            if (moveUnit(tr, place.pos, drop.pos, drop.side) !== null) editor.view.dispatch(tr)
            setPlace(null)
        } else if (dragRef.current !== null) {
            setIsOpen(true)
        }
        dragRef.current = null
        setDrop(null)
    }

    const handlePointerCancel = () => {
        dragRef.current = null
        setDrop(null)
    }

    const change = (apply: (tr: Editor['state']['tr'], pos: number) => unknown) => {
        if (place === null) return
        const { tr } = editor.state
        apply(tr, place.pos)
        if (tr.docChanged) editor.view.dispatch(tr)
        setPlace(null)
    }

    const findStep = (step: -1 | 1) => (place === null || !isOpen ? null : findNeighbor(editor.state.doc, place.pos, step))
    const above = findStep(-1)
    const below = findStep(1)
    const convertible = place === null || !isOpen ? null : findConvertible(editor.state.doc, place.pos)
    const placeId: unknown = place === null || !isOpen ? null : editor.state.doc.nodeAt(place.pos)?.attrs.id
    const isBusy = isOpen || drop !== null

    useEffect(() => {
        const frame = frameRef.current
        if (frame === null || isBusy) return
        const handleMove = (event: globalThis.PointerEvent) => {
            if (event.pointerType !== MOUSE || dragRef.current !== null) return
            const isOnHandle = event.target instanceof Element && event.target.closest('[data-slot=block-handle]') !== null
            if (!isOnHandle) setPlace(findPlace(event.clientX, event.clientY))
        }
        const handleLeave = () => dragRef.current === null && setPlace(null)
        const hide = () => setPlace(null)
        frame.addEventListener('pointermove', handleMove)
        frame.addEventListener('pointerleave', handleLeave)
        editor.on('update', hide)
        return () => {
            frame.removeEventListener('pointermove', handleMove)
            frame.removeEventListener('pointerleave', handleLeave)
            editor.off('update', hide)
        }
    })

    if (place === null || !editor.isEditable) return null

    return (
        <>
            <div className='absolute flex h-6 w-6 items-center max-md:hidden' style={{ left: `${place.left}px`, top: `${place.top}px` }}>
                <DropdownMenu open={isOpen} onOpenChange={setIsOpen}>
                    <DropdownMenuTrigger asChild>
                        <Button
                            type='button'
                            variant='ghost'
                            size='icon-xs'
                            tabIndex={-1}
                            aria-label={t('blockHandle')}
                            data-slot='block-handle'
                            onPointerDown={handlePointerDown}
                            onPointerMove={handlePointerMove}
                            onPointerUp={handlePointerUp}
                            onPointerCancel={handlePointerCancel}
                            className='cursor-grab touch-none text-muted-foreground active:translate-y-0 active:cursor-grabbing'>
                            <GripVertical aria-hidden='true' />
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align='start' onCloseAutoFocus={(event) => event.preventDefault()}>
                        <DropdownMenuItem
                            disabled={above === null}
                            onSelect={() => change((tr, pos) => above && moveUnit(tr, pos, above.pos, 'before'))}>
                            <ArrowUp aria-hidden='true' />
                            {t('blockMoveUp')}
                        </DropdownMenuItem>
                        <DropdownMenuItem
                            disabled={below === null}
                            onSelect={() => change((tr, pos) => below && moveUnit(tr, pos, below.pos, 'after'))}>
                            <ArrowDown aria-hidden='true' />
                            {t('blockMoveDown')}
                        </DropdownMenuItem>
                        <DropdownMenuItem onSelect={() => change(duplicateUnit)}>
                            <Copy aria-hidden='true' />
                            {t('blockDuplicate')}
                        </DropdownMenuItem>
                        {onCommentRequest === undefined || typeof placeId !== 'string' ? null : (
                            <DropdownMenuItem onSelect={() => onCommentRequest({ blockId: placeId, anchor: null })}>
                                <MessageSquarePlus aria-hidden='true' />
                                {t('comment.add')}
                            </DropdownMenuItem>
                        )}
                        {isOpen && canSyncUnit(editor.state.doc, place.pos) ? (
                            <DropdownMenuItem onSelect={() => change(syncUnit)}>
                                <Repeat2 aria-hidden='true' />
                                {t('synced.make')}
                            </DropdownMenuItem>
                        ) : null}
                        {convertible === null || memo === null ? null : (
                            <DropdownMenuItem onSelect={() => void convertBlock(memo.pageId, convertible.blockId, convertible.title)}>
                                <Database aria-hidden='true' />
                                {t('database.convertBlock')}
                            </DropdownMenuItem>
                        )}
                        <DropdownMenuSeparator />
                        <DropdownMenuItem onSelect={() => change(removeUnit)} className='text-destructive focus:text-destructive'>
                            <Trash2 aria-hidden='true' />
                            {t('remove')}
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            </div>
            {drop === null ? null : (
                <span
                    aria-hidden='true'
                    data-slot='block-drop-line'
                    className={cn('pointer-events-none absolute h-px bg-signal')}
                    style={{ left: `${drop.left}px`, top: `${drop.top}px`, width: `${drop.width}px` }}
                />
            )}
        </>
    )
}
