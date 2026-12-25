'use client'

import { type FC, type KeyboardEvent, type PointerEvent, useRef } from 'react'
import { AI_PANEL_WIDTH } from '@features/calendar/ai-chat-panel/ai-chat-panel.constant'
import { clamp } from '@shared/lib/math'

export type AiChatPanelResizeHandleProps = { label: string; width: number; onWidthChange: (width: number) => void }

const KEY_STEP_PX = 16
const PRIMARY_BUTTON = 0

/**
 * Line on the start edge of the panel that changes its width. It must be a direct child of the panel, because the width is measured from the end edge of its parent.
 */
export const AiChatPanelResizeHandle: FC<AiChatPanelResizeHandleProps> = ({ label, width, onWidthChange }) => {
    const isDraggingRef = useRef(false)

    const changeWidth = (nextWidth: number) => onWidthChange(Math.round(clamp(nextWidth, AI_PANEL_WIDTH.MIN, AI_PANEL_WIDTH.MAX)))

    const handlePointerDown = ({ button, currentTarget, pointerId }: PointerEvent<HTMLDivElement>) => {
        if (button !== PRIMARY_BUTTON) return
        isDraggingRef.current = true
        currentTarget.setPointerCapture(pointerId)
    }

    const handlePointerMove = ({ clientX, currentTarget: { parentElement } }: PointerEvent<HTMLDivElement>) => {
        if (!isDraggingRef.current || !parentElement) return
        changeWidth(parentElement.getBoundingClientRect().right - clientX)
    }

    const stopDragging = () => {
        isDraggingRef.current = false
    }

    const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
        const widthByKey: Partial<Record<string, number>> = {
            ArrowLeft: width + KEY_STEP_PX,
            ArrowRight: width - KEY_STEP_PX,
            Home: AI_PANEL_WIDTH.MIN,
            End: AI_PANEL_WIDTH.MAX,
        }
        const nextWidth = widthByKey[event.key]
        if (nextWidth === undefined) return

        event.preventDefault()
        changeWidth(nextWidth)
    }

    return (
        <div
            role='separator'
            tabIndex={0}
            aria-label={label}
            aria-orientation='vertical'
            aria-valuenow={width}
            aria-valuemin={AI_PANEL_WIDTH.MIN}
            aria-valuemax={AI_PANEL_WIDTH.MAX}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={stopDragging}
            onPointerCancel={stopDragging}
            onLostPointerCapture={stopDragging}
            onKeyDown={handleKeyDown}
            className='absolute inset-y-0 inset-s-0 z-10 w-px cursor-col-resize touch-none bg-border outline-none transition-colors after:absolute after:inset-y-0 after:-inset-x-1.5 hover:bg-ring focus-visible:bg-signal'
        />
    )
}
