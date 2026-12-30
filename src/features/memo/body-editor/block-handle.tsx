'use client'

import type { Editor } from '@tiptap/core'
import { ArrowDown, ArrowUp, Copy, Database, FileOutput, GripVertical, Link2, MessageSquarePlus, Repeat2, Trash2 } from 'lucide-react'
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
    type BlockGroup,
    duplicateGroup,
    findGroupAt,
    findGroupNeighbor,
    moveGroup,
    removeGroup,
    stepGroup,
} from '@features/memo/body-editor/block-group'
import { chooseBlock } from '@features/memo/body-editor/block-selection'
import { canSyncUnit, type DropSide, findConvertible, findUnitAt, listUnits, syncUnit } from '@features/memo/body-editor/block-units'
import { useStructureCommands } from '@features/memo/database/use-structure-commands'
import { useSyncedPlace } from '@features/memo/synced-block/synced-place'
import { copyText } from '@shared/lib/copy-text'
import { createBlockHref } from '@shared/memo/lib/memo-route'
import { DESTRUCTIVE_MENU_ITEM_CLASS } from '@shared/ui/destructive-menu-item.constant'

type BlockHandleProps = {
    editor: Editor
    frameRef: RefObject<HTMLDivElement | null>
    onCommentRequest?: (place: ThreadPlace) => void
    /** Wants to put blocks into another memo. Missing where the hub cannot read the text. */
    onMoveRequest?: (blockIds: readonly string[]) => void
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
export const BlockHandle: FC<BlockHandleProps> = ({ editor, frameRef, onCommentRequest, onMoveRequest }) => {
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

    /** Shows what the menu is about. Several chosen blocks stay chosen when the handle is one of theirs. */
    const openMenu = (pos: number) => {
        if (findGroupAt(editor.state, pos).length === 1) chooseBlock(editor, pos)
        setIsOpen(true)
    }

    const handlePointerUp = ({ shiftKey }: PointerEvent<HTMLButtonElement>) => {
        if (dragRef.current?.isMoving === true && drop !== null && place !== null) {
            const { tr } = editor.state
            if (moveGroup(tr, findGroupAt(editor.state, place.pos), drop.pos, drop.side)) editor.view.dispatch(tr)
            setPlace(null)
        } else if (dragRef.current !== null && place !== null) {
            if (shiftKey) chooseBlock(editor, place.pos, true)
            else openMenu(place.pos)
        }
        dragRef.current = null
        setDrop(null)
    }

    const handlePointerCancel = () => {
        dragRef.current = null
        setDrop(null)
    }

    const change = (apply: (tr: Editor['state']['tr'], group: BlockGroup) => unknown) => {
        if (place === null) return
        const { tr } = editor.state
        apply(tr, findGroupAt(editor.state, place.pos))
        if (tr.docChanged) editor.view.dispatch(tr)
        setPlace(null)
    }

    const copyLink = (pageId: string, blockId: string) =>
        void copyText(new URL(createBlockHref(pageId, blockId), window.location.origin).href, {
            success: t('blockLink.copied'),
            error: t('blockLink.failed'),
        })

    const group = place === null || !isOpen ? [] : findGroupAt(editor.state, place.pos)
    const canStep = (step: -1 | 1) => findGroupNeighbor(editor.state.doc, group, step) !== null
    const isSingle = group.length === 1
    const blockIds = group.map((pos): unknown => editor.state.doc.nodeAt(pos)?.attrs.id).filter((id) => typeof id === 'string')
    const convertible = place === null || !isSingle ? null : findConvertible(editor.state.doc, place.pos)
    const placeId: unknown = isSingle ? blockIds[0] : null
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
                        <DropdownMenuItem disabled={!canStep(-1)} onSelect={() => change((tr, chosen) => stepGroup(tr, chosen, -1))}>
                            <ArrowUp aria-hidden='true' />
                            {t('blockMoveUp')}
                        </DropdownMenuItem>
                        <DropdownMenuItem disabled={!canStep(1)} onSelect={() => change((tr, chosen) => stepGroup(tr, chosen, 1))}>
                            <ArrowDown aria-hidden='true' />
                            {t('blockMoveDown')}
                        </DropdownMenuItem>
                        <DropdownMenuItem onSelect={() => change(duplicateGroup)}>
                            <Copy aria-hidden='true' />
                            {t('blockDuplicate')}
                        </DropdownMenuItem>
                        {onMoveRequest === undefined || blockIds.length === 0 ? null : (
                            <DropdownMenuItem onSelect={() => onMoveRequest(blockIds)}>
                                <FileOutput aria-hidden='true' />
                                {t('moveBlocks.open')}
                            </DropdownMenuItem>
                        )}
                        {memo === null || typeof placeId !== 'string' ? null : (
                            <DropdownMenuItem onSelect={() => copyLink(memo.pageId, placeId)}>
                                <Link2 aria-hidden='true' />
                                {t('blockLink.copy')}
                            </DropdownMenuItem>
                        )}
                        {onCommentRequest === undefined || typeof placeId !== 'string' ? null : (
                            <DropdownMenuItem onSelect={() => onCommentRequest({ blockId: placeId, anchor: null })}>
                                <MessageSquarePlus aria-hidden='true' />
                                {t('comment.add')}
                            </DropdownMenuItem>
                        )}
                        {isSingle && canSyncUnit(editor.state.doc, place.pos) ? (
                            <DropdownMenuItem onSelect={() => change((tr, [pos]) => pos !== undefined && syncUnit(tr, pos))}>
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
                        <DropdownMenuItem onSelect={() => change(removeGroup)} className={DESTRUCTIVE_MENU_ITEM_CLASS}>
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
