'use client'

import { useEffect, useRef, type FC, type KeyboardEvent, type PointerEvent } from 'react'
import { createCurveLut, type CurvePoints } from '@shared/lib/color-adjustments'
import { clamp } from '@shared/lib/math'
import { cn } from '@shared/lib/utils'

type CurveEditorProps = {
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
const MIN_POINT_GAP = 0.02
const KEYBOARD_STEP = 0.01
const KEYBOARD_STEP_LARGE = 0.05
const DOUBLE_TAP_MS = 400
const CURVE_SAMPLES = 64
const GRID_LINES = [25, 50, 75]

const buildCurvePath = (points: CurvePoints) => {
    const lut = createCurveLut(points)
    let path = ''

    for (let index = 0; index <= CURVE_SAMPLES; index += 1) {
        const x = index / CURVE_SAMPLES
        const y = lut[Math.round(x * 255)] / 255
        path += `${index === 0 ? 'M' : 'L'}${(x * VIEW_SIZE).toFixed(2)} ${((1 - y) * VIEW_SIZE).toFixed(2)} `
    }

    return path.trim()
}

export const CurveEditor: FC<CurveEditorProps> = ({ points, color, label, getPointLabel, onChange, readOnly = false }) => {
    const svgRef = useRef<SVGSVGElement>(null)
    const dragIndexRef = useRef<number | null>(null)
    const lastTapRef = useRef<{ index: number; time: number } | null>(null)
    const pointsRef = useRef(points)

    useEffect(() => {
        pointsRef.current = points
    }, [points])

    const commit = (next: CurvePoints) => {
        pointsRef.current = next
        onChange(next)
    }

    const movePoint = (index: number, position: { x: number; y: number }) => {
        const current = pointsRef.current
        const isFirst = index === 0
        const isLast = index === current.length - 1
        const next = current.map((point) => ({ ...point }))
        const x = isFirst ? 0 : isLast ? 1 : clamp(position.x, current[index - 1].x + MIN_POINT_GAP, current[index + 1].x - MIN_POINT_GAP)

        next[index] = { x, y: clamp(position.y, 0, 1) }
        commit(next)
    }

    const removePoint = (index: number) => {
        const current = pointsRef.current

        if (index <= 0 || index >= current.length - 1) {
            return
        }

        commit(current.filter((_, pointIndex) => pointIndex !== index))
    }

    const getPosition = (event: PointerEvent<SVGSVGElement>) => {
        const bounds = event.currentTarget.getBoundingClientRect()

        return {
            x: clamp((event.clientX - bounds.left) / bounds.width, 0, 1),
            y: clamp(1 - (event.clientY - bounds.top) / bounds.height, 0, 1),
        }
    }

    const handleSurfacePointerDown = (event: PointerEvent<SVGSVGElement>) => {
        if (dragIndexRef.current !== null) {
            return
        }

        const current = pointsRef.current
        const position = getPosition(event)
        const found = current.findIndex((point) => point.x > position.x)
        const insertAt = clamp(found === -1 ? current.length : found, 1, current.length - 1)
        const minimum = current[insertAt - 1].x + MIN_POINT_GAP
        const maximum = current[insertAt].x - MIN_POINT_GAP

        if (minimum >= maximum) {
            return
        }

        const next = [...current.slice(0, insertAt), { x: clamp(position.x, minimum, maximum), y: position.y }, ...current.slice(insertAt)]
        commit(next)
        dragIndexRef.current = insertAt
        event.currentTarget.setPointerCapture(event.pointerId)
    }

    const handlePointerMove = (event: PointerEvent<SVGSVGElement>) => {
        if (dragIndexRef.current === null) {
            return
        }

        movePoint(dragIndexRef.current, getPosition(event))
    }

    const handlePointerUp = (event: PointerEvent<SVGSVGElement>) => {
        if (dragIndexRef.current === null) {
            return
        }

        dragIndexRef.current = null

        if (event.currentTarget.hasPointerCapture(event.pointerId)) {
            event.currentTarget.releasePointerCapture(event.pointerId)
        }
    }

    const handlePointPointerDown = (event: PointerEvent<SVGGElement>, index: number) => {
        event.stopPropagation()
        const lastTap = lastTapRef.current

        if (lastTap && lastTap.index === index && event.timeStamp - lastTap.time < DOUBLE_TAP_MS) {
            lastTapRef.current = null
            dragIndexRef.current = null
            removePoint(index)
            return
        }

        lastTapRef.current = { index, time: event.timeStamp }
        dragIndexRef.current = index
        svgRef.current?.setPointerCapture(event.pointerId)
    }

    const handlePointKeyDown = (event: KeyboardEvent<SVGGElement>, index: number) => {
        const current = pointsRef.current[index]
        const step = event.shiftKey ? KEYBOARD_STEP_LARGE : KEYBOARD_STEP
        const isInterior = index > 0 && index < pointsRef.current.length - 1

        if (event.key === 'ArrowUp') {
            movePoint(index, { x: current.x, y: current.y + step })
        } else if (event.key === 'ArrowDown') {
            movePoint(index, { x: current.x, y: current.y - step })
        } else if (event.key === 'ArrowLeft' && isInterior) {
            movePoint(index, { x: current.x - step, y: current.y })
        } else if (event.key === 'ArrowRight' && isInterior) {
            movePoint(index, { x: current.x + step, y: current.y })
        } else if ((event.key === 'Delete' || event.key === 'Backspace') && isInterior) {
            removePoint(index)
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
            className={cn('mx-auto block h-52 w-52 border border-border bg-background', readOnly ? 'cursor-default' : 'touch-none select-none')}
            onPointerDown={readOnly ? undefined : handleSurfacePointerDown}
            onPointerMove={readOnly ? undefined : handlePointerMove}
            onPointerUp={readOnly ? undefined : handlePointerUp}
            onPointerCancel={readOnly ? undefined : handlePointerUp}>
            <g className='text-border'>
                {GRID_LINES.map((position) => (
                    <g key={position}>
                        <line x1={position} y1={0} x2={position} y2={VIEW_SIZE} stroke='currentColor' strokeWidth={0.4} />
                        <line x1={0} y1={position} x2={VIEW_SIZE} y2={position} stroke='currentColor' strokeWidth={0.4} />
                    </g>
                ))}
            </g>
            <line x1={0} y1={VIEW_SIZE} x2={VIEW_SIZE} y2={0} stroke='currentColor' strokeWidth={0.4} strokeDasharray='2 2' className='text-border' />
            <path d={buildCurvePath(points)} fill='none' stroke={color} strokeWidth={1.6} strokeLinecap='round' />
            {readOnly &&
                points.map((point, index) => <circle key={index} cx={point.x * VIEW_SIZE} cy={(1 - point.y) * VIEW_SIZE} r={1.6} fill={color} />)}
            {!readOnly &&
                points.map((point, index) => (
                    <g
                        key={index}
                        role='slider'
                        tabIndex={0}
                        aria-label={getPointLabel(index)}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={Math.round(point.y * 100)}
                        aria-orientation='vertical'
                        className='cursor-grab outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-signal active:cursor-grabbing'
                        onPointerDown={(event) => handlePointPointerDown(event, index)}
                        onKeyDown={(event) => handlePointKeyDown(event, index)}>
                        <circle cx={point.x * VIEW_SIZE} cy={(1 - point.y) * VIEW_SIZE} r={HANDLE_HIT_RADIUS} fill='transparent' />
                        <circle
                            cx={point.x * VIEW_SIZE}
                            cy={(1 - point.y) * VIEW_SIZE}
                            r={HANDLE_RADIUS}
                            fill={color}
                            stroke='var(--color-background)'
                            strokeWidth={0.9}
                        />
                    </g>
                ))}
        </svg>
    )
}
