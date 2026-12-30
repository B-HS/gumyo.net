'use client'

import { type FC, type PointerEvent, type ReactNode, useEffect, useRef, useState } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { drawPaper, type OpenedPictures } from '@features/memo/drawing/draw-paper'
import { type DrawingItem, type DrawingStroke, PAPER_WIDTH } from '@features/memo/drawing/drawing'
import {
    type Box,
    eraseAt,
    erasePartAt,
    findAt,
    findInside,
    getItemsBox,
    makeSpace,
    moveItem,
    type Place,
    scaleItem,
    toShape,
} from '@features/memo/drawing/drawing-items'
import type { DrawingTool } from '@features/memo/drawing/drawing-tool'

type DrawingCanvasProps = {
    label: string
    items: readonly DrawingItem[]
    height: number
    tool: DrawingTool
    pictures: OpenedPictures
    /** The picture that is drawn on. Without one the paper is white. */
    photo: HTMLImageElement | null
    /** Whether the dark theme turns the colors around. */
    isInk: boolean
    /** The places of the chosen things in the list. */
    selection: readonly number[]
    /** What stands above the paper. */
    children?: ReactNode
    onSelect: (selection: readonly number[]) => void
    onChange: (items: readonly DrawingItem[]) => void
    onWrite: (place: Place) => void
}

type Press = { id: number; hasPen: boolean; start: Place; kind: 'draw' | 'move' | 'scale' | 'lasso'; holdTimer: ReturnType<typeof setTimeout> | null }

const PEN = 'pen'
const TOUCH = 'touch'
const MOUSE_PRESSURE = 0.5
const ERASER_RADIUS = 12
const TOUCH_RADIUS = 10
const HANDLE_RADIUS = 22
const MIN_SCALE = 0.1
const MIN_MOVE = 3
/** How long a pen rests at the end of a stroke before the stroke becomes a neat shape. */
const HOLD_MS = 600
const PERCENT = 100
const CURSORS = {
    select: 'cursor-default',
    pen: 'cursor-crosshair',
    eraser: 'cursor-cell',
    shape: 'cursor-crosshair',
    text: 'cursor-text',
    space: 'cursor-ns-resize',
}

const isWithin = ({ left, top, right, bottom }: Box, { x, y }: Place) => x >= left && x <= right && y >= top && y <= bottom

/** The paper. Once a pen has touched it, fingers no longer draw, so that the hand can lie on it. */
export const DrawingCanvas: FC<DrawingCanvasProps> = ({
    label,
    items,
    height,
    tool,
    pictures,
    photo,
    isInk,
    selection,
    children,
    onSelect,
    onChange,
    onWrite,
}) => {
    const canvasRef = useRef<HTMLCanvasElement>(null)
    const pressRef = useRef<Press>({ id: -1, hasPen: false, start: { x: 0, y: 0 }, kind: 'draw', holdTimer: null })
    const [draft, setDraft] = useState<readonly DrawingItem[] | null>(null)
    const [lasso, setLasso] = useState<readonly Place[] | null>(null)

    const shown = draft ?? items
    const chosenBox = getItemsBox(selection.flatMap((index) => shown[index] ?? []))

    const readPoints = (event: PointerEvent<HTMLCanvasElement>) => {
        const rect = event.currentTarget.getBoundingClientRect()
        const scale = PAPER_WIDTH / rect.width
        const events = event.nativeEvent.getCoalescedEvents?.() ?? []
        return (events.length === 0 ? [event.nativeEvent] : events).map(({ clientX, clientY, pressure, pointerType }) => ({
            x: Math.round((clientX - rect.left) * scale * 10) / 10,
            y: Math.round((clientY - rect.top) * scale * 10) / 10,
            pressure: pointerType === PEN ? Math.round(pressure * 100) / 100 : MOUSE_PRESSURE,
        }))
    }

    const erase = (current: readonly DrawingItem[], places: readonly Place[]) =>
        places.reduce<readonly DrawingItem[]>((left, place) => (tool.eraser === 'part' ? erasePartAt : eraseAt)(left, place, ERASER_RADIUS), current)

    const addToStroke = (current: readonly DrawingItem[], points: ReturnType<typeof readPoints>): readonly DrawingItem[] => {
        const last = current.at(-1)
        if (last?.type !== 'stroke') return current
        return [...current.slice(0, -1), { ...last, points: [...last.points, ...points.flatMap(({ x, y, pressure }) => [x, y, pressure])] }]
    }

    const stopHolding = () => {
        const press = pressRef.current
        if (press.holdTimer !== null) clearTimeout(press.holdTimer)
        press.holdTimer = null
    }

    const waitForHold = (current: readonly DrawingItem[]) => {
        stopHolding()
        const stroke = current.at(-1)
        const shape = stroke?.type === 'stroke' && stroke.tool !== 'marker' ? toShape(stroke) : null
        if (shape === null) return
        pressRef.current.holdTimer = setTimeout(() => setDraft([...current.slice(0, -1), shape]), HOLD_MS)
    }

    const startSelecting = (place: Place) => {
        const press = pressRef.current
        if (chosenBox !== null && Math.hypot(place.x - chosenBox.right, place.y - chosenBox.bottom) <= HANDLE_RADIUS) press.kind = 'scale'
        else if (chosenBox !== null && isWithin(chosenBox, place)) press.kind = 'move'
        else {
            const found = findAt(items, place, TOUCH_RADIUS)
            onSelect(found)
            press.kind = found.length > 0 ? 'move' : 'lasso'
            if (found.length === 0) setLasso([place])
        }
        setDraft(items)
    }

    const handlePointerDown = (event: PointerEvent<HTMLCanvasElement>) => {
        const press = pressRef.current
        if (event.pointerType === PEN) press.hasPen = true
        if (event.button !== 0 || draft !== null || (event.pointerType === TOUCH && press.hasPen)) return
        const points = readPoints(event)
        const place = points[0]
        if (place === undefined) return
        /** The text field that opens takes the focus itself. */
        if (tool.mode === 'text') return onWrite(place)
        event.preventDefault()
        event.currentTarget.setPointerCapture(event.pointerId)
        press.id = event.pointerId
        press.start = place
        press.kind = 'draw'
        if (tool.mode === 'select') return startSelecting(place)
        if (tool.mode === 'eraser') return setDraft(erase(items, points))
        if (tool.mode === 'space') return setDraft(items)
        const { color, size, shape, pen } = tool
        if (tool.mode === 'shape') return setDraft([...items, { type: 'shape', shape, color, size, x: place.x, y: place.y, width: 0, height: 0 }])
        const stroke: DrawingStroke = { type: 'stroke', tool: pen, color, size, points: [] }
        setDraft(addToStroke([...items, stroke], points))
    }

    const drag = (current: readonly DrawingItem[], place: Place) => {
        const { start, kind } = pressRef.current
        const chosen = getItemsBox(selection.flatMap((index) => items[index] ?? []))
        if (kind === 'lasso') return setLasso([...(lasso ?? []), place])
        if (kind === 'move')
            return setDraft(items.map((item, index) => (selection.includes(index) ? moveItem(item, place.x - start.x, place.y - start.y) : item)))
        if (chosen === null) return setDraft(current)
        const scale = Math.max(
            MIN_SCALE,
            (place.x - chosen.left) / (chosen.right - chosen.left),
            (place.y - chosen.top) / (chosen.bottom - chosen.top),
        )
        setDraft(items.map((item, index) => (selection.includes(index) ? scaleItem(item, { x: chosen.left, y: chosen.top }, scale) : item)))
    }

    const handlePointerMove = (event: PointerEvent<HTMLCanvasElement>) => {
        const { id, start } = pressRef.current
        if (draft === null || event.pointerId !== id) return
        const points = readPoints(event)
        const place = points.at(-1)
        if (place === undefined) return
        if (tool.mode === 'select') return drag(draft, place)
        if (tool.mode === 'eraser') return setDraft(erase(draft, points))
        if (tool.mode === 'space') return setDraft(makeSpace(items, start.y, place.y - start.y))
        const last = draft.at(-1)
        if (tool.mode === 'shape' && last?.type === 'shape')
            return setDraft([...draft.slice(0, -1), { ...last, width: place.x - start.x, height: place.y - start.y }])
        if (last?.type !== 'stroke') return
        const next = addToStroke(draft, points)
        setDraft(next)
        waitForHold(next)
    }

    const handlePointerEnd = (event: PointerEvent<HTMLCanvasElement>) => {
        const { id, start, kind } = pressRef.current
        if (draft === null || event.pointerId !== id) return
        stopHolding()
        setDraft(null)
        setLasso(null)
        if (kind === 'lasso') return onSelect(findInside(items, lasso ?? []))
        const place = readPoints(event).at(-1) ?? start
        const isPressOnly = Math.hypot(place.x - start.x, place.y - start.y) < MIN_MOVE
        if (isPressOnly && tool.mode !== 'pen' && tool.mode !== 'eraser') return
        if (draft.length !== items.length || draft.some((item, index) => item !== items[index])) onChange(draft)
    }

    useEffect(() => {
        const canvas = canvasRef.current
        if (canvas === null) return
        const draw = () => {
            const ratio = window.devicePixelRatio || 1
            canvas.width = Math.max(1, Math.round(canvas.clientWidth * ratio))
            canvas.height = Math.max(1, Math.round((canvas.width * height) / PAPER_WIDTH))
            drawPaper(canvas, shown, pictures, photo ?? 'white')
        }
        draw()
        const observer = new ResizeObserver(draw)
        observer.observe(canvas)
        return () => observer.disconnect()
    }, [height, shown, pictures, photo])

    useEffect(() => stopHolding, [])

    return (
        <div className='@container relative w-full'>
            <canvas
                ref={canvasRef}
                role='img'
                aria-label={label}
                style={{ aspectRatio: `${PAPER_WIDTH} / ${height}` }}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerEnd}
                onPointerCancel={handlePointerEnd}
                className={cn('block w-full touch-none select-none', isInk && 'memo-drawing', CURSORS[tool.mode])}
            />
            {lasso === null ? null : (
                <svg
                    aria-hidden='true'
                    viewBox={`0 0 ${PAPER_WIDTH} ${height}`}
                    className='pointer-events-none absolute inset-0 size-full text-signal'>
                    <polyline
                        points={lasso.map(({ x, y }) => `${x},${y}`).join(' ')}
                        fill='none'
                        stroke='currentColor'
                        strokeWidth={2}
                        strokeDasharray='6 4'
                    />
                </svg>
            )}
            {chosenBox === null ? null : (
                <span
                    aria-hidden='true'
                    data-slot='drawing-selection'
                    style={{
                        left: `${(chosenBox.left / PAPER_WIDTH) * PERCENT}%`,
                        top: `${(chosenBox.top / height) * PERCENT}%`,
                        width: `${((chosenBox.right - chosenBox.left) / PAPER_WIDTH) * PERCENT}%`,
                        height: `${((chosenBox.bottom - chosenBox.top) / height) * PERCENT}%`,
                    }}
                    className='pointer-events-none absolute border border-dashed border-signal'>
                    <span className='absolute -end-1.5 -bottom-1.5 size-3 border border-signal bg-background' />
                </span>
            )}
            {children}
        </div>
    )
}
