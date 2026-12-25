'use client'

import { useRef, type FC, type KeyboardEvent, type PointerEvent } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { clamp } from '@shared/lib/math'
import type { CurvePoint, CurvePoints } from '@shared/scan-cropper/lib/color-adjustments'
import { createCurveLut, TONE_LUT_SIZE } from '@shared/scan-cropper/lib/tone-curve'

export type CurveEditorProps = {
    points: CurvePoints
    color: string
    label: string
    getPointLabel: (index: number) => string
    onChange: (points: CurvePoints) => void
    readOnly?: boolean
}

const VIEW_SIZE = 100
const HANDLE_RADIUS = 2.2
const HANDLE_HIT_RADIUS = 5
const READ_ONLY_POINT_RADIUS = 1.6
const MIN_POINT_GAP = 0.02
const KEYBOARD_STEP = 0.01
const KEYBOARD_STEP_LARGE = 0.05
const DOUBLE_TAP_MS = 400
const CURVE_SAMPLES = 64
const LUT_MAX = TONE_LUT_SIZE - 1
const GRID_LINES = [25, 50, 75]
const PRIMARY_BUTTON = 0

const toViewX = (x: number) => x * VIEW_SIZE
const toViewY = (y: number) => (1 - y) * VIEW_SIZE

const buildCurvePath = (points: CurvePoints) => {
    const lut = createCurveLut(points)

    return Array.from({ length: CURVE_SAMPLES + 1 }, (_, index) => {
        const x = index / CURVE_SAMPLES
        const y = (lut[Math.round(x * LUT_MAX)] ?? 0) / LUT_MAX
        return `${index === 0 ? 'M' : 'L'}${toViewX(x).toFixed(2)} ${toViewY(y).toFixed(2)}`
    }).join(' ')
}

const getPosition = (event: PointerEvent<SVGSVGElement>): CurvePoint => {
    const bounds = event.currentTarget.getBoundingClientRect()

    return {
        x: clamp((event.clientX - bounds.left) / bounds.width, 0, 1),
        y: clamp(1 - (event.clientY - bounds.top) / bounds.height, 0, 1),
    }
}

const isDragStart = (event: PointerEvent) => event.isPrimary && event.button === PRIMARY_BUTTON

export const CurveEditor: FC<CurveEditorProps> = ({ points, color, label, getPointLabel, onChange, readOnly = false }) => {
    const svgRef = useRef<SVGSVGElement>(null)
    const dragRef = useRef<{ index: number; pointerId: number } | null>(null)
    const lastTapRef = useRef<{ index: number; time: number } | null>(null)

    const isInterior = (index: number) => index > 0 && index < points.length - 1

    const movePoint = (index: number, position: CurvePoint) => {
        const previous = points[index - 1]
        const following = points[index + 1]
        const edgeX = previous ? 1 : 0
        const x = previous && following ? clamp(position.x, previous.x + MIN_POINT_GAP, following.x - MIN_POINT_GAP) : edgeX

        onChange(points.with(index, { x, y: clamp(position.y, 0, 1) }))
    }

    const startDrag = (index: number, pointerId: number) => {
        dragRef.current = { index, pointerId }
        svgRef.current?.setPointerCapture(pointerId)
    }

    const handleSurfacePointerDown = (event: PointerEvent<SVGSVGElement>) => {
        if (!isDragStart(event) || dragRef.current) return

        const position = getPosition(event)
        const found = points.findIndex((point) => point.x > position.x)
        const insertAt = clamp(found === -1 ? points.length : found, 1, points.length - 1)
        const previous = points[insertAt - 1]
        const following = points[insertAt]
        if (!previous || !following) return

        const minimum = previous.x + MIN_POINT_GAP
        const maximum = following.x - MIN_POINT_GAP
        if (minimum >= maximum) return

        onChange(points.toSpliced(insertAt, 0, { x: clamp(position.x, minimum, maximum), y: position.y }))
        startDrag(insertAt, event.pointerId)
    }

    const handlePointerMove = (event: PointerEvent<SVGSVGElement>) => {
        const drag = dragRef.current
        if (drag?.pointerId === event.pointerId) movePoint(drag.index, getPosition(event))
    }

    const handlePointerEnd = (event: PointerEvent<SVGSVGElement>) => {
        if (dragRef.current?.pointerId === event.pointerId) dragRef.current = null
    }

    const handlePointPointerDown = (event: PointerEvent<SVGGElement>, index: number) => {
        event.stopPropagation()
        if (!isDragStart(event) || dragRef.current) return

        const lastTap = lastTapRef.current
        if (lastTap?.index === index && event.timeStamp - lastTap.time < DOUBLE_TAP_MS) {
            lastTapRef.current = null
            if (isInterior(index)) onChange(points.toSpliced(index, 1))
            return
        }

        lastTapRef.current = { index, time: event.timeStamp }
        startDrag(index, event.pointerId)
    }

    const handlePointKeyDown = (event: KeyboardEvent<SVGGElement>, index: number, point: CurvePoint) => {
        const step = event.shiftKey ? KEYBOARD_STEP_LARGE : KEYBOARD_STEP

        if (event.key === 'ArrowUp') {
            movePoint(index, { x: point.x, y: point.y + step })
        } else if (event.key === 'ArrowDown') {
            movePoint(index, { x: point.x, y: point.y - step })
        } else if (event.key === 'ArrowLeft' && isInterior(index)) {
            movePoint(index, { x: point.x - step, y: point.y })
        } else if (event.key === 'ArrowRight' && isInterior(index)) {
            movePoint(index, { x: point.x + step, y: point.y })
        } else if ((event.key === 'Delete' || event.key === 'Backspace') && isInterior(index)) {
            onChange(points.toSpliced(index, 1))
        } else {
            return
        }

        event.preventDefault()
    }

    return (
        <svg
            ref={svgRef}
            viewBox={`0 0 ${VIEW_SIZE} ${VIEW_SIZE}`}
            role='group'
            aria-label={label}
            className={cn('mx-auto block size-52 border border-border bg-sidebar', readOnly ? 'cursor-default' : 'touch-none select-none')}
            onPointerDown={readOnly ? undefined : handleSurfacePointerDown}
            onPointerMove={readOnly ? undefined : handlePointerMove}
            onPointerUp={readOnly ? undefined : handlePointerEnd}
            onPointerCancel={readOnly ? undefined : handlePointerEnd}
            onLostPointerCapture={readOnly ? undefined : handlePointerEnd}>
            <g className='text-border' stroke='currentColor' strokeWidth={0.4}>
                {GRID_LINES.map((position) => (
                    <g key={position}>
                        <line x1={position} y1={0} x2={position} y2={VIEW_SIZE} />
                        <line x1={0} y1={position} x2={VIEW_SIZE} y2={position} />
                    </g>
                ))}
                <line x1={0} y1={VIEW_SIZE} x2={VIEW_SIZE} y2={0} strokeDasharray='2 2' />
            </g>
            <path d={buildCurvePath(points)} fill='none' stroke={color} strokeWidth={1.6} strokeLinecap='round' />
            {points.map((point, index) =>
                readOnly ? (
                    <circle key={index} cx={toViewX(point.x)} cy={toViewY(point.y)} r={READ_ONLY_POINT_RADIUS} fill={color} />
                ) : (
                    <g
                        key={index}
                        role='slider'
                        tabIndex={0}
                        aria-label={getPointLabel(index)}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={Math.round(point.y * 100)}
                        aria-orientation='vertical'
                        className='cursor-grab focus-visible:outline-ring active:cursor-grabbing'
                        onPointerDown={(event) => handlePointPointerDown(event, index)}
                        onKeyDown={(event) => handlePointKeyDown(event, index, point)}>
                        <circle cx={toViewX(point.x)} cy={toViewY(point.y)} r={HANDLE_HIT_RADIUS} fill='transparent' />
                        <circle
                            cx={toViewX(point.x)}
                            cy={toViewY(point.y)}
                            r={HANDLE_RADIUS}
                            fill={color}
                            stroke='var(--sp-background)'
                            strokeWidth={0.9}
                        />
                    </g>
                ),
            )}
        </svg>
    )
}
