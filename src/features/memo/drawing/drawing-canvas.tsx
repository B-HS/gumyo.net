'use client'

import { type FC, type PointerEvent, useEffect, useRef, useState } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { type DrawingColor, type DrawingStroke, type DrawingTool, drawPaper, eraseAt, PAPER_WIDTH } from '@features/memo/drawing/drawing'

type DrawingCanvasProps = {
    label: string
    strokes: readonly DrawingStroke[]
    height: number
    tool: DrawingTool
    color: DrawingColor
    size: number
    onChange: (strokes: readonly DrawingStroke[]) => void
}

const PEN = 'pen'
const TOUCH = 'touch'
const MOUSE_PRESSURE = 0.5
const ERASER_RADIUS = 12

/** The paper. Once a pen has touched it, fingers no longer draw, so that the hand can lie on it. */
export const DrawingCanvas: FC<DrawingCanvasProps> = ({ label, strokes, height, tool, color, size, onChange }) => {
    const canvasRef = useRef<HTMLCanvasElement>(null)
    const pointerRef = useRef<{ id: number; hasPen: boolean }>({ id: -1, hasPen: false })
    const [draft, setDraft] = useState<readonly DrawingStroke[] | null>(null)

    const shown = draft ?? strokes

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

    const addTo = (current: readonly DrawingStroke[], event: PointerEvent<HTMLCanvasElement>, isNew: boolean) => {
        const points = readPoints(event)
        if (tool === 'eraser') return points.reduce((left, { x, y }) => eraseAt(left, x, y, ERASER_RADIUS), current)
        const added = points.flatMap(({ x, y, pressure }) => [x, y, pressure])
        const last = isNew ? undefined : current.at(-1)
        if (last === undefined) return [...current, { tool, color, size, points: added }]
        return [...current.slice(0, -1), { ...last, points: [...last.points, ...added] }]
    }

    const handlePointerDown = (event: PointerEvent<HTMLCanvasElement>) => {
        const pointer = pointerRef.current
        if (event.pointerType === PEN) pointer.hasPen = true
        if (event.button !== 0 || draft !== null || (event.pointerType === TOUCH && pointer.hasPen)) return
        event.preventDefault()
        event.currentTarget.setPointerCapture(event.pointerId)
        pointer.id = event.pointerId
        setDraft(addTo(strokes, event, true))
    }

    const handlePointerMove = (event: PointerEvent<HTMLCanvasElement>) => {
        if (draft !== null && event.pointerId === pointerRef.current.id) setDraft(addTo(draft, event, false))
    }

    const handlePointerEnd = (event: PointerEvent<HTMLCanvasElement>) => {
        if (draft === null || event.pointerId !== pointerRef.current.id) return
        setDraft(null)
        if (draft.length !== strokes.length || draft.at(-1) !== strokes.at(-1)) onChange(draft)
    }

    useEffect(() => {
        const canvas = canvasRef.current
        if (canvas === null) return
        const draw = () => {
            const ratio = window.devicePixelRatio || 1
            canvas.width = Math.max(1, Math.round(canvas.clientWidth * ratio))
            canvas.height = Math.max(1, Math.round((canvas.width * height) / PAPER_WIDTH))
            drawPaper(canvas, shown)
        }
        draw()
        const observer = new ResizeObserver(draw)
        observer.observe(canvas)
        return () => observer.disconnect()
    }, [height, shown])

    return (
        <canvas
            ref={canvasRef}
            role='img'
            aria-label={label}
            style={{ aspectRatio: `${PAPER_WIDTH} / ${height}` }}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerEnd}
            onPointerCancel={handlePointerEnd}
            className={cn('memo-drawing block w-full touch-none select-none', tool === 'eraser' ? 'cursor-cell' : 'cursor-crosshair')}
        />
    )
}
