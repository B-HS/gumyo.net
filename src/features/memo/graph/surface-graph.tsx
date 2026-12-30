'use client'

import { useTranslations } from 'next-intl'
import { type FC, type KeyboardEvent, type PointerEvent, useRef, useState } from 'react'
import type { Variables } from '@features/memo/calculation/evaluate'
import { drawSurface, FIRST_TURN, measureSurface, SURFACE_REACH, turnSurface } from '@features/memo/graph/surface'
import { formatResult } from '@features/memo/calculation/evaluate'

type SurfaceGraphProps = { label: string; expression: string; constants: Variables }

const TURN_PER_PX = 0.01
const KEY_TURN = 0.15
const MIN_TINT = 8
const TINT_RANGE = 72
const TURNS: Readonly<Record<string, readonly [right: number, down: number]>> = {
    ArrowLeft: [-KEY_TURN, 0],
    ArrowRight: [KEY_TURN, 0],
    ArrowUp: [0, KEY_TURN],
    ArrowDown: [0, -KEY_TURN],
}

/** A surface over a ground from -5 to 5. It can be turned to be seen from all sides, and is darker the higher it is. */
export const SurfaceGraph: FC<SurfaceGraphProps> = ({ label, expression, constants }) => {
    const dragRef = useRef<{ left: number; top: number } | null>(null)
    const [turn, setTurn] = useState(FIRST_TURN)

    const t = useTranslations('memo')
    const shape = measureSurface(expression, constants)
    const [lowest, highest] = [shape.lowest, shape.highest].map((value) => formatResult({ value: Number(value.toPrecision(4)), isGrouped: false }))

    const handlePointerDown = (event: PointerEvent<SVGSVGElement>) => {
        event.currentTarget.setPointerCapture?.(event.pointerId)
        dragRef.current = { left: event.clientX, top: event.clientY }
    }

    const handlePointerMove = ({ clientX, clientY }: PointerEvent<SVGSVGElement>) => {
        const { current: from } = dragRef
        if (from === null) return
        dragRef.current = { left: clientX, top: clientY }
        setTurn((former) => turnSurface(former, (clientX - from.left) * TURN_PER_PX, (clientY - from.top) * TURN_PER_PX))
    }

    const handlePointerEnd = () => {
        dragRef.current = null
    }

    const handleKeyDown = (event: KeyboardEvent<SVGSVGElement>) => {
        const { [event.key]: step } = TURNS
        if (step === undefined) return
        event.preventDefault()
        event.stopPropagation()
        setTurn(turnSurface(turn, ...step))
    }

    return (
        <figure className='flex flex-col'>
            <svg
                role='application'
                aria-label={t('graph.surface', { formula: label })}
                tabIndex={0}
                viewBox='-1.1 -1 2.2 2'
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerEnd}
                onPointerCancel={handlePointerEnd}
                onKeyDown={handleKeyDown}
                className='block h-80 w-full cursor-grab touch-pan-y outline-none focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset active:cursor-grabbing'>
                {drawSurface(shape, turn).map(({ key, points, height }) => (
                    <polygon
                        key={key}
                        points={points}
                        strokeWidth={0.004}
                        className='stroke-foreground/40'
                        style={{
                            fill: `color-mix(in oklab, var(--sp-foreground) ${Math.round(MIN_TINT + height * TINT_RANGE)}%, var(--sp-background))`,
                        }}
                    />
                ))}
            </svg>
            <figcaption className='px-3 pb-1.5 font-mono text-2xs leading-4 text-muted-foreground'>
                {t('graph.surfaceNote', { formula: label, reach: SURFACE_REACH, lowest: lowest ?? '', highest: highest ?? '' })}
            </figcaption>
        </figure>
    )
}
