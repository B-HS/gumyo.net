'use client'

import { type FC, type PointerEvent, type RefObject, useRef } from 'react'
import { VirtualScroll, type VirtualScrollProps } from '@sharpening/core/components/virtual-scroll'
import { cn } from '@sharpening/core/lib/cn'

type ScrollbarProps = Pick<VirtualScrollProps, 'orientation'> & {
    /** Element that scrolls. Without it the bar belongs to the page. */
    targetRef?: RefObject<HTMLElement | null>
}
type ThumbDrag = { pointerId: number; startY: number; lastY: number; scrollTop: number; scrollRange: number }

const TRACK_SELECTOR = "[data-slot='virtual-scroll-track-y']"
const THUMB_SELECTOR = "[data-slot='virtual-scroll-thumb-y']"
const TRACK_MARGIN_PX = 4
const THUMB_CLASS_NAME =
    '[&_[data-slot=virtual-scroll-thumb-x]]:touch-none [&_[data-slot=virtual-scroll-thumb-y]]:touch-none pointer-coarse:[&_[data-slot=virtual-scroll-thumb-y]]:before:absolute pointer-coarse:[&_[data-slot=virtual-scroll-thumb-y]]:before:-inset-y-2 pointer-coarse:[&_[data-slot=virtual-scroll-thumb-y]]:before:-right-0.5 pointer-coarse:[&_[data-slot=virtual-scroll-thumb-y]]:before:-left-4'
const AREA_CLASS_NAME =
    'pointer-events-none absolute inset-0 print:hidden [&_.sp-virtual-track]:pointer-events-none [&_[data-visible=true]>*]:pointer-events-auto pointer-fine:[&_[data-scrollable=true]>*]:pointer-events-auto pointer-fine:[:hover>&]:[&_[data-scrollable=true]]:opacity-100 pointer-fine:[:hover>[contenteditable=false]>&]:[&_[data-scrollable=true]]:opacity-100'

const readScrollTop = (target?: HTMLElement | null) => (target ? target.scrollTop : window.scrollY)

const readScrollRange = (target?: HTMLElement | null) => {
    const contentHeight = (target ?? document.documentElement).scrollHeight
    return Math.max(0, contentHeight - (target ? target.clientHeight : window.innerHeight))
}

const readThumbTravel = (thumb: Element) => {
    const trackHeight = thumb.closest(TRACK_SELECTOR)?.clientHeight ?? 0
    return Math.max(1, trackHeight - TRACK_MARGIN_PX * 2 - thumb.clientHeight)
}

/**
 * Scrollbar of the page or of `targetRef`. It drags the vertical thumb itself instead of leaving that to `VirtualScroll`, which touch screens interrupt
 * with a scroll of their own, which starts a smooth scroll of the page for each move, and which jumps when a list grows during the drag.
 * The bar of an element lies over its parent, shows while the mouse is in there, and takes the pointer only on its thumb. Use `ScrollFrame` for one.
 * In an editor, whose parts have to be kept from being edited, a `contenteditable=false` element may stand between them.
 */
export const Scrollbar: FC<ScrollbarProps> = ({ targetRef, orientation }) => {
    const dragRef = useRef<ThumbDrag | null>(null)

    const startDrag = (pointerId: number, pointerY: number) => {
        const target = targetRef?.current
        const drag = { pointerId, startY: pointerY, lastY: pointerY, scrollTop: readScrollTop(target), scrollRange: readScrollRange(target) }
        dragRef.current = drag
        return drag
    }

    const handlePointerDownCapture = (event: PointerEvent<HTMLDivElement>) => {
        const thumb = event.target instanceof Element ? event.target.closest(THUMB_SELECTOR) : null
        if (!thumb) return

        event.preventDefault()
        event.stopPropagation()
        if (event.button !== 0 || dragRef.current) return

        thumb.setPointerCapture(event.pointerId)
        event.currentTarget.dataset.dragging = 'true'
        startDrag(event.pointerId, event.clientY)
    }

    const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
        const lastDrag = dragRef.current
        if (lastDrag?.pointerId !== event.pointerId || !(event.target instanceof Element)) return

        const target = targetRef?.current
        const isRangeChanged = lastDrag.scrollRange !== readScrollRange(target)
        const { startY, scrollTop, scrollRange } = isRangeChanged ? startDrag(event.pointerId, lastDrag.lastY) : lastDrag
        const distance = ((event.clientY - startY) / readThumbTravel(event.target)) * scrollRange

        if (dragRef.current) dragRef.current.lastY = event.clientY
        ;(target ?? window).scrollTo({ top: Math.min(Math.max(scrollTop + distance, 0), scrollRange), behavior: 'instant' })
    }

    const handlePointerEnd = (event: PointerEvent<HTMLDivElement>) => {
        if (dragRef.current?.pointerId !== event.pointerId) return

        dragRef.current = null
        event.currentTarget.dataset.dragging = 'false'
    }

    const isPageBar = targetRef === undefined

    return (
        <div
            data-slot='scrollbar'
            onPointerDownCapture={handlePointerDownCapture}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerEnd}
            onPointerCancel={handlePointerEnd}
            onLostPointerCapture={handlePointerEnd}
            className={cn('data-[dragging=true]:[&_.sp-virtual-track]:opacity-100', THUMB_CLASS_NAME, !isPageBar && AREA_CLASS_NAME)}>
            <VirtualScroll
                mode={isPageBar ? 'window' : 'container'}
                targetRef={targetRef}
                orientation={orientation}
                enableDragSwipe={false}
                enableWheelHorizontal={false}
                className='absolute inset-0'
            />
        </div>
    )
}
