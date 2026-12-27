'use client'

import { type FC, type PointerEvent, useRef } from 'react'
import { VirtualScroll } from '@sharpening/core/components/virtual-scroll'

type ThumbDrag = { pointerId: number; pointerY: number; scrollY: number; scrollRange: number }

const TRACK_SELECTOR = "[data-slot='virtual-scroll-track-y']"
const THUMB_SELECTOR = "[data-slot='virtual-scroll-thumb-y']"
const TRACK_MARGIN_PX = 4
const THUMB_CLASS_NAME =
    '[&_[data-slot=virtual-scroll-thumb-y]]:touch-none pointer-coarse:[&_[data-slot=virtual-scroll-thumb-y]]:before:absolute pointer-coarse:[&_[data-slot=virtual-scroll-thumb-y]]:before:-inset-y-2 pointer-coarse:[&_[data-slot=virtual-scroll-thumb-y]]:before:-right-0.5 pointer-coarse:[&_[data-slot=virtual-scroll-thumb-y]]:before:-left-4'

const readScrollRange = () => Math.max(0, document.documentElement.scrollHeight - window.innerHeight)

const readThumbTravel = (thumb: Element) => {
    const trackHeight = thumb.closest(TRACK_SELECTOR)?.clientHeight ?? 0
    return Math.max(1, trackHeight - TRACK_MARGIN_PX * 2 - thumb.clientHeight)
}

/**
 * Scrollbar of the page. It drags the thumb itself instead of leaving that to `VirtualScroll`, which touch screens interrupt with a scroll of their own,
 * which starts a smooth scroll for each move, and which jumps when a list grows during the drag.
 */
export const PageScrollbar: FC = () => {
    const dragRef = useRef<ThumbDrag | null>(null)

    const startDrag = ({ pointerId, clientY }: PointerEvent) => {
        dragRef.current = { pointerId, pointerY: clientY, scrollY: window.scrollY, scrollRange: readScrollRange() }
    }

    const handlePointerDownCapture = (event: PointerEvent<HTMLDivElement>) => {
        const thumb = event.target instanceof Element ? event.target.closest(THUMB_SELECTOR) : null
        if (!thumb) return

        event.preventDefault()
        event.stopPropagation()
        if (event.button !== 0 || dragRef.current) return

        thumb.setPointerCapture(event.pointerId)
        event.currentTarget.dataset.dragging = 'true'
        startDrag(event)
    }

    const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
        const drag = dragRef.current
        if (drag?.pointerId !== event.pointerId || !(event.target instanceof Element)) return
        if (drag.scrollRange !== readScrollRange()) {
            startDrag(event)
            return
        }

        const distance = ((event.clientY - drag.pointerY) / readThumbTravel(event.target)) * drag.scrollRange
        window.scrollTo({ top: Math.min(Math.max(drag.scrollY + distance, 0), drag.scrollRange), behavior: 'instant' })
    }

    const handlePointerEnd = (event: PointerEvent<HTMLDivElement>) => {
        if (dragRef.current?.pointerId !== event.pointerId) return

        dragRef.current = null
        event.currentTarget.dataset.dragging = 'false'
    }

    return (
        <div
            data-slot='page-scrollbar'
            onPointerDownCapture={handlePointerDownCapture}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerEnd}
            onPointerCancel={handlePointerEnd}
            onLostPointerCapture={handlePointerEnd}
            className={`data-[dragging=true]:[&_.sp-virtual-track]:opacity-100 ${THUMB_CLASS_NAME}`}>
            <VirtualScroll mode='window' />
        </div>
    )
}
