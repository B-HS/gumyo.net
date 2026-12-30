'use client'

import { Maximize, Minus, Plus } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, type KeyboardEvent, type PointerEvent, useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from 'react'
import { Button } from '@sharpening/core/components/button'
import type { Variables } from '@features/memo/calculation/evaluate'
import { CHART_TONE_CLASS } from '@features/memo/chart/chart-tone.constant'
import { drawCurve, FIRST_VIEW, listTicks, movePlane, type PlaneView, toPlaneX, toPlaneY, zoomPlane } from '@features/memo/graph/plane'
import type { GraphLine } from '@features/memo/graph/read-graph'

type PlaneGraphProps = { curves: readonly GraphLine[]; constants: Variables }

const HEIGHT_PX = 280
const FALLBACK_WIDTH_PX = 640
const KEY_STEP_PX = 40
const ZOOM_STEP = 1.5
const WHEEL_ZOOM = 1.1
const LABEL_GAP_PX = 4
const MOVES: Readonly<Record<string, readonly [left: number, up: number]>> = {
    ArrowLeft: [KEY_STEP_PX, 0],
    ArrowRight: [-KEY_STEP_PX, 0],
    ArrowUp: [0, KEY_STEP_PX],
    ArrowDown: [0, -KEY_STEP_PX],
}
const ZOOMS: Readonly<Record<string, number>> = { '+': ZOOM_STEP, '=': ZOOM_STEP, '-': 1 / ZOOM_STEP }

/** Curves on a plane that can be moved and zoomed. */
export const PlaneGraph: FC<PlaneGraphProps> = ({ curves, constants }) => {
    const frameRef = useRef<SVGSVGElement>(null)
    const dragRef = useRef<{ left: number; top: number } | null>(null)
    const [width, setWidth] = useState(FALLBACK_WIDTH_PX)
    const [view, setView] = useState<PlaneView>(FIRST_VIEW)

    const t = useTranslations('memo')
    const size = { width, height: HEIGHT_PX }
    const axisX = Math.min(HEIGHT_PX, Math.max(0, toPlaneY(view, size, 0)))
    const axisY = Math.min(width, Math.max(0, toPlaneX(view, size, 0)))

    const handlePointerDown = (event: PointerEvent<SVGSVGElement>) => {
        event.currentTarget.setPointerCapture?.(event.pointerId)
        dragRef.current = { left: event.clientX, top: event.clientY }
    }

    const handlePointerMove = ({ clientX, clientY }: PointerEvent<SVGSVGElement>) => {
        const { current: from } = dragRef
        if (from === null) return
        dragRef.current = { left: clientX, top: clientY }
        setView((former) => movePlane(former, clientX - from.left, clientY - from.top))
    }

    const handlePointerEnd = () => {
        dragRef.current = null
    }

    const handleKeyDown = (event: KeyboardEvent<SVGSVGElement>) => {
        const { [event.key]: move } = MOVES
        const { [event.key]: zoom } = ZOOMS
        if (event.altKey || event.ctrlKey || event.metaKey || (move === undefined && zoom === undefined)) return
        event.preventDefault()
        event.stopPropagation()
        setView(move === undefined ? zoomPlane(view, zoom ?? 1) : movePlane(view, ...move))
    }

    const handleWheel = useEffectEvent((event: WheelEvent) => {
        if (!event.ctrlKey && !event.metaKey) return
        event.preventDefault()
        const box = frameRef.current?.getBoundingClientRect()
        const point = box === undefined ? undefined : { x: event.clientX - box.left - box.width / 2, y: event.clientY - box.top - box.height / 2 }
        setView(zoomPlane(view, event.deltaY > 0 ? 1 / WHEEL_ZOOM : WHEEL_ZOOM, point))
    })

    useEffect(() => {
        const { current: frame } = frameRef
        const listen = (event: WheelEvent) => handleWheel(event)
        frame?.addEventListener('wheel', listen, { passive: false })
        return () => frame?.removeEventListener('wheel', listen)
    }, [])

    useLayoutEffect(() => {
        const { current: frame } = frameRef
        if (frame === null || typeof ResizeObserver === 'undefined') return
        const observer = new ResizeObserver(([entry]) => {
            if (entry !== undefined && entry.contentRect.width > 0) setWidth(entry.contentRect.width)
        })
        observer.observe(frame)
        return () => observer.disconnect()
    }, [])

    return (
        <div className='relative'>
            <svg
                ref={frameRef}
                role='application'
                aria-label={t('graph.plane', { formulas: curves.map(({ text }) => text).join(', ') })}
                tabIndex={0}
                viewBox={`0 0 ${width} ${HEIGHT_PX}`}
                height={HEIGHT_PX}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerEnd}
                onPointerCancel={handlePointerEnd}
                onKeyDown={handleKeyDown}
                className='block w-full cursor-grab touch-pan-y font-mono text-2xs outline-none select-none focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset active:cursor-grabbing'>
                {listTicks(view.x, view.scale, width).map((value) => {
                    const left = toPlaneX(view, size, value)
                    return (
                        <g key={`x${value}`}>
                            <line x1={left} x2={left} y1={0} y2={HEIGHT_PX} className='stroke-border' strokeWidth={value === 0 ? 0 : 0.5} />
                            {value === 0 ? null : (
                                <text
                                    x={left + LABEL_GAP_PX}
                                    y={Math.min(HEIGHT_PX - LABEL_GAP_PX, axisX + 12)}
                                    fontSize={10}
                                    className='fill-muted-foreground'>
                                    {value}
                                </text>
                            )}
                        </g>
                    )
                })}
                {listTicks(view.y, view.scale, HEIGHT_PX).map((value) => {
                    const top = toPlaneY(view, size, value)
                    return (
                        <g key={`y${value}`}>
                            <line x1={0} x2={width} y1={top} y2={top} className='stroke-border' strokeWidth={value === 0 ? 0 : 0.5} />
                            {value === 0 ? null : (
                                <text
                                    x={Math.min(width - 32, axisY + LABEL_GAP_PX)}
                                    y={top - LABEL_GAP_PX}
                                    fontSize={10}
                                    className='fill-muted-foreground'>
                                    {value}
                                </text>
                            )}
                        </g>
                    )
                })}
                <path d={`M0 ${axisX}H${width}M${axisY} 0V${HEIGHT_PX}`} className='stroke-muted-foreground' fill='none' />
                {curves.map(({ id, expression }, index) => (
                    <path
                        key={id}
                        data-slot='graph-curve'
                        d={drawCurve(expression, constants, view, size)}
                        fill='none'
                        stroke='currentColor'
                        strokeWidth={2}
                        strokeLinejoin='round'
                        className={CHART_TONE_CLASS[index % CHART_TONE_CLASS.length]}
                    />
                ))}
            </svg>
            <div className='absolute end-2 top-2 flex flex-col border border-border bg-card print:hidden'>
                <Button
                    type='button'
                    variant='ghost'
                    size='icon-sm'
                    aria-label={t('graph.closer')}
                    onClick={() => setView(zoomPlane(view, ZOOM_STEP))}>
                    <Plus aria-hidden='true' />
                </Button>
                <Button
                    type='button'
                    variant='ghost'
                    size='icon-sm'
                    aria-label={t('graph.farther')}
                    onClick={() => setView(zoomPlane(view, 1 / ZOOM_STEP))}>
                    <Minus aria-hidden='true' />
                </Button>
                <Button
                    type='button'
                    variant='ghost'
                    size='icon-sm'
                    aria-label={t('graph.reset')}
                    disabled={view === FIRST_VIEW}
                    onClick={() => setView(FIRST_VIEW)}>
                    <Maximize aria-hidden='true' />
                </Button>
            </div>
        </div>
    )
}
