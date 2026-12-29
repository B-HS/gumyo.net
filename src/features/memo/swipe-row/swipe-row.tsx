'use client'

import { type FC, type MouseEvent, type PointerEvent, type PropsWithChildren, useRef, useState } from 'react'
import { Button } from '@sharpening/core/components/button'
import { cn } from '@sharpening/core/lib/cn'
import type { MemoAction } from '@features/memo/memo-action/memo-action.type'
import { clampSwipeOffset, isHorizontalSwipe, shouldOpenSwipe, SWIPE_ACTION_WIDTH_PX } from '@features/memo/swipe-row/swipe-offset'

type SwipeRowProps = PropsWithChildren<{ isOpen: boolean; actions: readonly MemoAction[]; onOpenChange: (isOpen: boolean) => void }>

/** Shows actions behind a row when a finger pushes it aside. The same actions must also be in a menu, for everyone who does not swipe. */
export const SwipeRow: FC<SwipeRowProps> = ({ isOpen, actions, onOpenChange, children }) => {
    const startRef = useRef<{ x: number; y: number; isSwiping: boolean } | null>(null)
    const shouldSkipClickRef = useRef(false)
    const [dragOffset, setDragOffset] = useState<number | null>(null)

    const width = actions.length * SWIPE_ACTION_WIDTH_PX
    const restOffset = isOpen ? -width : 0
    const offset = dragOffset ?? restOffset

    const handlePointerDown = ({ pointerType, clientX: x, clientY: y }: PointerEvent) => {
        shouldSkipClickRef.current = false
        if (pointerType === 'touch') startRef.current = { x, y, isSwiping: false }
    }

    const handlePointerMove = (event: PointerEvent) => {
        const start = startRef.current
        if (start === null) return

        const deltaX = event.clientX - start.x
        if (!start.isSwiping && !isHorizontalSwipe(deltaX, event.clientY - start.y)) return

        if (!start.isSwiping) event.currentTarget.setPointerCapture(event.pointerId)
        startRef.current = { ...start, isSwiping: true }
        setDragOffset(clampSwipeOffset(restOffset + deltaX, width))
    }

    const handlePointerEnd = () => {
        if (startRef.current?.isSwiping && dragOffset !== null) {
            shouldSkipClickRef.current = true
            onOpenChange(shouldOpenSwipe(dragOffset, width, isOpen))
        }
        startRef.current = null
        setDragOffset(null)
    }

    const handleClickCapture = (event: MouseEvent) => {
        if (!shouldSkipClickRef.current && !isOpen) return

        event.preventDefault()
        event.stopPropagation()
        if (!shouldSkipClickRef.current) onOpenChange(false)
        shouldSkipClickRef.current = false
    }

    const runAction = (onSelect: () => void) => {
        onOpenChange(false)
        onSelect()
    }

    return (
        <div data-slot='swipe-row' data-open={isOpen} className='relative flex min-w-0 flex-1 overflow-hidden'>
            <div inert={!isOpen} data-slot='swipe-actions' className='absolute inset-y-0 right-0 flex items-stretch'>
                {actions.map(({ key, label, icon, isDestructive = false, onSelect }) => (
                    <Button
                        key={key}
                        type='button'
                        variant={isDestructive ? 'destructive' : 'ghost'}
                        size='bar-sm'
                        onClick={() => runAction(onSelect)}
                        className={cn('w-14 flex-col gap-1 px-0', !isDestructive && 'border-s border-border')}>
                        {icon}
                        {label}
                    </Button>
                ))}
            </div>
            <div
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerEnd}
                onPointerCancel={handlePointerEnd}
                onClickCapture={handleClickCapture}
                style={offset === 0 ? undefined : { transform: `translateX(${offset}px)` }}
                className={cn(
                    'relative flex min-w-0 flex-1 touch-pan-y bg-card',
                    dragOffset === null && 'transition-transform duration-150 ease-standard motion-reduce:transition-none',
                )}>
                {children}
            </div>
        </div>
    )
}
