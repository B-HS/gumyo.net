'use client'

import { type FC, type KeyboardEvent, type PointerEvent, useState } from 'react'
import { clamp } from '@shared/lib/math'

export type SidebarResize = {
    label: string
    /** `null` is the usual width. */
    width: number | null
    onWidthChange: (width: number | null) => void
}

export const SIDEBAR_WIDTH = { MIN: 200, USUAL: 256, MAX: 420 } as const
const KEY_STEP_PX = 16
const PRIMARY_BUTTON = 0

/** The line at the end of the sidebar, which changes how wide it is. A double press brings the usual width back. */
export const SidebarResizeHandle: FC<SidebarResize> = ({ label, width, onWidthChange }) => {
    const [isDragging, setIsDragging] = useState(false)

    const shownWidth = width ?? SIDEBAR_WIDTH.USUAL
    const changeWidth = (next: number) => onWidthChange(Math.round(clamp(next, SIDEBAR_WIDTH.MIN, SIDEBAR_WIDTH.MAX)))

    const handlePointerDown = ({ button, currentTarget, pointerId }: PointerEvent<HTMLDivElement>) => {
        if (button !== PRIMARY_BUTTON) return
        setIsDragging(true)
        currentTarget.setPointerCapture(pointerId)
    }

    const handlePointerMove = ({ clientX, currentTarget: { parentElement } }: PointerEvent<HTMLDivElement>) => {
        if (isDragging && parentElement) changeWidth(clientX - parentElement.getBoundingClientRect().left)
    }

    const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
        const widths: Partial<Record<string, number>> = {
            ArrowLeft: shownWidth - KEY_STEP_PX,
            ArrowRight: shownWidth + KEY_STEP_PX,
            Home: SIDEBAR_WIDTH.MIN,
            End: SIDEBAR_WIDTH.MAX,
        }
        const next = widths[event.key]
        if (next === undefined) return
        event.preventDefault()
        changeWidth(next)
    }

    return (
        <div
            role='separator'
            tabIndex={0}
            aria-label={label}
            aria-orientation='vertical'
            aria-valuenow={shownWidth}
            aria-valuemin={SIDEBAR_WIDTH.MIN}
            aria-valuemax={SIDEBAR_WIDTH.MAX}
            data-dragging={isDragging}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onLostPointerCapture={() => setIsDragging(false)}
            onDoubleClick={() => onWidthChange(null)}
            onKeyDown={handleKeyDown}
            className='absolute inset-y-0 inset-e-0 z-10 w-1.5 cursor-col-resize touch-none outline-none after:absolute after:inset-y-0 after:inset-e-0 after:w-px after:transition-colors hover:after:bg-ring focus-visible:after:bg-signal data-[dragging=true]:after:bg-ring'
        />
    )
}
