'use client'

import { useEffect, useRef, useState, type CSSProperties, type FC, type KeyboardEvent, type PointerEvent } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { getKeyboardBoundsU, roundCoordinate, type Point } from '@entities/keyboard-studio/kle/geometry'
import type { KleKey, KleKeyboard } from '@entities/keyboard-studio/kle/types'
import {
    createSelectionRect,
    findKeyIndexAt,
    findKeyIndicesInRect,
    mergeIndices,
    toggleIndex,
    type SelectionRect,
} from '@features/keyboard-studio/keyboard/canvas-hit'
import { KeyShape } from '@features/keyboard-studio/keyboard/key-shape'
import { KEY_UNIT_PX } from '@features/keyboard-studio/keyboard/keycap-size.constant'
import { clamp } from '@shared/lib/math'

const VIEWBOX_PADDING_PX = 44
const PLATE_PADDING_PX = 14
const PLATE_RADIUS_PX = 2
const MIN_ZOOM = 0.4
const MAX_ZOOM = 4
const ZOOM_STEP = 1.1
const DRAG_THRESHOLD_PX = 4
const MOVE_SNAP_U = 0.25
const RESIZE_STEP_U = 0.25
const NUDGE_STEP_U = 0.25
const NUDGE_STEP_LARGE_U = 1

const DOT_BACKDROP_STYLE: CSSProperties = {
    backgroundImage: 'radial-gradient(var(--sp-border) 1px, transparent 1px)',
    backgroundSize: '16px 16px',
    backgroundPosition: '-1px -1px',
}

type ViewTransform = { k: number; tx: number; ty: number }

const IDENTITY_VIEW: ViewTransform = { k: 1, tx: 0, ty: 0 }

type SelectionModifier = 'plain' | 'toggle' | 'add'

type Gesture =
    | { kind: 'pan'; pointerId: number; lastX: number; lastY: number }
    | { kind: 'move'; pointerId: number; startX: number; startY: number; movingIndices: number[]; index: number; offset: Point; moved: boolean }
    | { kind: 'rubber'; pointerId: number; startX: number; startY: number; startU: Point; base: number[]; moved: boolean }
    | { kind: 'select'; pointerId: number; index: number; modifier: SelectionModifier }

const snapToQuarter = (value: number) => Math.round(value / MOVE_SNAP_U) * MOVE_SNAP_U

const clientToUserSpace = (svg: SVGSVGElement, clientX: number, clientY: number) => {
    const screenMatrix = svg.getScreenCTM()
    if (!screenMatrix) return { x: 0, y: 0 }
    const userPoint = new DOMPoint(clientX, clientY).matrixTransform(screenMatrix.inverse())
    return { x: userPoint.x, y: userPoint.y }
}

const getSelectionModifier = (event: PointerEvent): SelectionModifier => {
    if (event.ctrlKey || event.metaKey) return 'toggle'
    return event.shiftKey ? 'add' : 'plain'
}

const isDrag = (event: PointerEvent, start: { startX: number; startY: number }) =>
    Math.hypot(event.clientX - start.startX, event.clientY - start.startY) >= DRAG_THRESHOLD_PX

type KeyboardCanvasProps = {
    keyboard: KleKeyboard
    selectedIndices: number[]
    resetViewToken: number
    getKeys: () => KleKey[]
    getSelection: () => number[]
    onSelectionChange: (indices: number[]) => void
    onMoveSelection: (deltaX: number, deltaY: number) => void
    onResizeSelection: (deltaWidth: number, deltaHeight: number) => void
    onDeleteSelection: () => void
    onAddKey: () => void
    onCopySelection: () => void
    onCutSelection: () => void
    onPaste: () => void
    className?: string
}

export const KeyboardCanvas: FC<KeyboardCanvasProps> = ({
    keyboard,
    selectedIndices,
    resetViewToken,
    getKeys,
    getSelection,
    onSelectionChange,
    onMoveSelection,
    onResizeSelection,
    onDeleteSelection,
    onAddKey,
    onCopySelection,
    onCutSelection,
    onPaste,
    className,
}) => {
    const svgRef = useRef<SVGSVGElement>(null)
    const gestureRef = useRef<Gesture | null>(null)
    const spaceRef = useRef(false)

    const [view, setView] = useState<ViewTransform>(IDENTITY_VIEW)
    const [isPanning, setIsPanning] = useState(false)
    const [isSpaceHeld, setIsSpaceHeld] = useState(false)
    const [preview, setPreview] = useState<{ indices: number[]; x: number; y: number } | null>(null)
    const [rubber, setRubber] = useState<SelectionRect | null>(null)
    const [appliedViewToken, setAppliedViewToken] = useState(resetViewToken)

    if (appliedViewToken !== resetViewToken) {
        setAppliedViewToken(resetViewToken)
        setView(IDENTITY_VIEW)
    }

    const bounds = getKeyboardBoundsU(keyboard.keys)
    const contentLeft = bounds.minX * KEY_UNIT_PX
    const contentTop = bounds.minY * KEY_UNIT_PX
    const contentWidth = bounds.width * KEY_UNIT_PX
    const contentHeight = bounds.height * KEY_UNIT_PX
    const viewBox = `${contentLeft - VIEWBOX_PADDING_PX} ${contentTop - VIEWBOX_PADDING_PX} ${contentWidth + VIEWBOX_PADDING_PX * 2} ${contentHeight + VIEWBOX_PADDING_PX * 2}`

    const selectedSet = new Set(selectedIndices)
    const previewSet = preview ? new Set(preview.indices) : null

    const toContentU = (clientX: number, clientY: number) => {
        const svg = svgRef.current
        if (!svg) return { x: 0, y: 0 }
        const user = clientToUserSpace(svg, clientX, clientY)
        return { x: (user.x - view.tx) / view.k / KEY_UNIT_PX, y: (user.y - view.ty) / view.k / KEY_UNIT_PX }
    }

    const cycleSelection = (direction: 1 | -1) => {
        const count = getKeys().length
        if (count === 0) return
        const anchor = getSelection().at(-1) ?? (direction === 1 ? -1 : 0)
        onSelectionChange([(anchor + direction + count) % count])
    }

    const handlePointerDown = (event: PointerEvent<SVGSVGElement>) => {
        if (event.button !== 0 && event.button !== 1) return
        const svg = svgRef.current
        if (!svg) return
        const cursor = toContentU(event.clientX, event.clientY)
        svg.focus()
        svg.setPointerCapture(event.pointerId)
        const isPan = event.button === 1 || (event.button === 0 && spaceRef.current)
        if (isPan) {
            gestureRef.current = { kind: 'pan', pointerId: event.pointerId, lastX: event.clientX, lastY: event.clientY }
            setIsPanning(true)
            return
        }
        const hit = findKeyIndexAt(getKeys(), cursor)
        const selection = getSelection()
        const modifier = getSelectionModifier(event)
        if (hit !== null) {
            if (modifier === 'plain') {
                const inSelection = selection.includes(hit)
                const movingIndices = inSelection ? selection : [hit]
                if (!inSelection) onSelectionChange([hit])
                gestureRef.current = {
                    kind: 'move',
                    pointerId: event.pointerId,
                    startX: event.clientX,
                    startY: event.clientY,
                    movingIndices,
                    index: hit,
                    offset: { x: 0, y: 0 },
                    moved: false,
                }
                return
            }
            gestureRef.current = { kind: 'select', pointerId: event.pointerId, index: hit, modifier }
            return
        }
        gestureRef.current = {
            kind: 'rubber',
            pointerId: event.pointerId,
            startX: event.clientX,
            startY: event.clientY,
            startU: cursor,
            base: modifier === 'plain' ? [] : selection,
            moved: false,
        }
    }

    const handlePointerMove = (event: PointerEvent<SVGSVGElement>) => {
        const gesture = gestureRef.current
        const svg = svgRef.current
        if (!gesture || !svg || gesture.pointerId !== event.pointerId) return
        if (gesture.kind === 'pan') {
            const previousUser = clientToUserSpace(svg, gesture.lastX, gesture.lastY)
            const currentUser = clientToUserSpace(svg, event.clientX, event.clientY)
            gesture.lastX = event.clientX
            gesture.lastY = event.clientY
            setView((previous) => ({
                k: previous.k,
                tx: previous.tx + (currentUser.x - previousUser.x),
                ty: previous.ty + (currentUser.y - previousUser.y),
            }))
            return
        }
        if (gesture.kind === 'move') {
            if (!gesture.moved && !isDrag(event, gesture)) return
            gesture.moved = true
            const cursor = toContentU(event.clientX, event.clientY)
            const start = toContentU(gesture.startX, gesture.startY)
            gesture.offset = { x: snapToQuarter(cursor.x - start.x), y: snapToQuarter(cursor.y - start.y) }
            setPreview({ indices: gesture.movingIndices, ...gesture.offset })
            return
        }
        if (gesture.kind === 'rubber') {
            if (!gesture.moved && !isDrag(event, gesture)) return
            gesture.moved = true
            const cursor = toContentU(event.clientX, event.clientY)
            const rect = createSelectionRect(gesture.startU, cursor)
            setRubber(rect)
            onSelectionChange(mergeIndices(gesture.base, findKeyIndicesInRect(getKeys(), rect)))
        }
    }

    const endGesture = (event: PointerEvent<SVGSVGElement>) => {
        const gesture = gestureRef.current
        if (!gesture || gesture.pointerId !== event.pointerId) return null
        if (svgRef.current?.hasPointerCapture(event.pointerId)) svgRef.current.releasePointerCapture(event.pointerId)
        gestureRef.current = null
        setIsPanning(false)
        setPreview(null)
        setRubber(null)
        return gesture
    }

    const handlePointerUp = (event: PointerEvent<SVGSVGElement>) => {
        const gesture = endGesture(event)
        if (!gesture || gesture.kind === 'pan') return
        if (gesture.kind === 'move') {
            if (!gesture.moved) onSelectionChange([gesture.index])
            else if (gesture.offset.x !== 0 || gesture.offset.y !== 0) onMoveSelection(gesture.offset.x, gesture.offset.y)
            return
        }
        if (gesture.kind === 'rubber') {
            if (!gesture.moved) onSelectionChange([])
            return
        }
        const selection = getSelection()
        onSelectionChange(gesture.modifier === 'toggle' ? toggleIndex(selection, gesture.index) : mergeIndices(selection, [gesture.index]))
    }

    const handlePointerCancel = (event: PointerEvent<SVGSVGElement>) => {
        endGesture(event)
    }

    const handleDoubleClick = () => setView(IDENTITY_VIEW)

    const handleKeyDown = (event: KeyboardEvent<SVGSVGElement>) => {
        if (event.key === ' ') {
            spaceRef.current = true
            setIsSpaceHeld(true)
            event.preventDefault()
            return
        }
        const modifier = event.ctrlKey || event.metaKey
        if (event.key === 'Delete' || event.key === 'Backspace') {
            event.preventDefault()
            onDeleteSelection()
            return
        }
        if (event.key === 'Escape') {
            onSelectionChange([])
            return
        }
        if (event.key === 'ArrowLeft') {
            event.preventDefault()
            if (event.shiftKey) onResizeSelection(-RESIZE_STEP_U, 0)
            else onMoveSelection(modifier ? -NUDGE_STEP_LARGE_U : -NUDGE_STEP_U, 0)
            return
        }
        if (event.key === 'ArrowRight') {
            event.preventDefault()
            if (event.shiftKey) onResizeSelection(RESIZE_STEP_U, 0)
            else onMoveSelection(modifier ? NUDGE_STEP_LARGE_U : NUDGE_STEP_U, 0)
            return
        }
        if (event.key === 'ArrowUp') {
            event.preventDefault()
            if (event.shiftKey) onResizeSelection(0, -RESIZE_STEP_U)
            else onMoveSelection(0, modifier ? -NUDGE_STEP_LARGE_U : -NUDGE_STEP_U)
            return
        }
        if (event.key === 'ArrowDown') {
            event.preventDefault()
            if (event.shiftKey) onResizeSelection(0, RESIZE_STEP_U)
            else onMoveSelection(0, modifier ? NUDGE_STEP_LARGE_U : NUDGE_STEP_U)
            return
        }
        if (event.key === 'a' || event.key === 'A') {
            event.preventDefault()
            if (modifier) onSelectionChange(getKeys().map((_, index) => index))
            else onAddKey()
            return
        }
        if (modifier && (event.key === 'c' || event.key === 'C')) {
            event.preventDefault()
            onCopySelection()
            return
        }
        if (modifier && (event.key === 'x' || event.key === 'X')) {
            event.preventDefault()
            onCutSelection()
            return
        }
        if (modifier && (event.key === 'v' || event.key === 'V')) {
            event.preventDefault()
            onPaste()
            return
        }
        if (modifier && event.key === ']') {
            event.preventDefault()
            cycleSelection(1)
            return
        }
        if (modifier && event.key === '[') {
            event.preventDefault()
            cycleSelection(-1)
        }
    }

    const handleKeyUp = (event: KeyboardEvent<SVGSVGElement>) => {
        if (event.key === ' ') {
            spaceRef.current = false
            setIsSpaceHeld(false)
        }
    }

    const handleBlur = () => {
        spaceRef.current = false
        setIsSpaceHeld(false)
    }

    useEffect(() => {
        const svg = svgRef.current
        if (!svg) return
        const handleWheel = (event: WheelEvent) => {
            event.preventDefault()
            const cursor = clientToUserSpace(svg, event.clientX, event.clientY)
            setView((previous) => {
                const factor = event.deltaY < 0 ? ZOOM_STEP : 1 / ZOOM_STEP
                const nextScale = clamp(previous.k * factor, MIN_ZOOM, MAX_ZOOM)
                const localX = (cursor.x - previous.tx) / previous.k
                const localY = (cursor.y - previous.ty) / previous.k
                return { k: nextScale, tx: cursor.x - localX * nextScale, ty: cursor.y - localY * nextScale }
            })
        }
        svg.addEventListener('wheel', handleWheel, { passive: false })
        return () => svg.removeEventListener('wheel', handleWheel)
    }, [])

    const getCursorClass = () => {
        if (isPanning || preview) return 'cursor-grabbing'
        return isSpaceHeld ? 'cursor-grab' : 'cursor-default'
    }

    return (
        <svg
            ref={svgRef}
            viewBox={viewBox}
            tabIndex={0}
            preserveAspectRatio='xMidYMid meet'
            role='application'
            aria-label={keyboard.meta.name ? `Keyboard layout: ${keyboard.meta.name}` : 'Keyboard layout'}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerCancel}
            onDoubleClick={handleDoubleClick}
            onKeyDown={handleKeyDown}
            onKeyUp={handleKeyUp}
            onBlur={handleBlur}
            style={DOT_BACKDROP_STYLE}
            className={cn('h-full w-full touch-none select-none bg-sidebar focus-visible:-outline-offset-1', getCursorClass(), className)}>
            <g transform={`translate(${view.tx} ${view.ty}) scale(${view.k})`}>
                {keyboard.meta.backcolor && (
                    <rect
                        x={contentLeft - PLATE_PADDING_PX}
                        y={contentTop - PLATE_PADDING_PX}
                        width={contentWidth + PLATE_PADDING_PX * 2}
                        height={contentHeight + PLATE_PADDING_PX * 2}
                        rx={PLATE_RADIUS_PX}
                        fill={keyboard.meta.backcolor}
                        className='stroke-muted-foreground'
                        strokeWidth={1}
                        vectorEffect='non-scaling-stroke'
                    />
                )}
                {keyboard.keys.map((key, keyIndex) => {
                    const isSelected = selectedSet.has(keyIndex)
                    const isPreviewing = previewSet?.has(keyIndex) && preview
                    const transform = isPreviewing
                        ? `translate(${roundCoordinate(preview.x * KEY_UNIT_PX)} ${roundCoordinate(preview.y * KEY_UNIT_PX)})`
                        : undefined
                    return (
                        <g key={keyIndex} transform={transform}>
                            <KeyShape kleKey={key} isSelected={isSelected} />
                        </g>
                    )
                })}
                {rubber && (
                    <rect
                        x={roundCoordinate(rubber.minX * KEY_UNIT_PX)}
                        y={roundCoordinate(rubber.minY * KEY_UNIT_PX)}
                        width={roundCoordinate((rubber.maxX - rubber.minX) * KEY_UNIT_PX)}
                        height={roundCoordinate((rubber.maxY - rubber.minY) * KEY_UNIT_PX)}
                        className='fill-primary/15 stroke-primary'
                        strokeWidth={1}
                        vectorEffect='non-scaling-stroke'
                    />
                )}
            </g>
        </svg>
    )
}
