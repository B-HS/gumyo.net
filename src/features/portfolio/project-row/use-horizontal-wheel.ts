'use client'

import { type RefObject, useEffect, useState } from 'react'

const EDGE_TOLERANCE_PX = 1

const getMaxScrollLeft = ({ scrollWidth, clientWidth }: HTMLElement) => scrollWidth - clientWidth

const canScrollBy = (scroller: HTMLElement, delta: number) =>
    delta < 0 ? scroller.scrollLeft > EDGE_TOLERANCE_PX : scroller.scrollLeft < getMaxScrollLeft(scroller) - EDGE_TOLERANCE_PX

/**
 * Turns the vertical wheel into a horizontal scroll of the row, and returns how far the row has scrolled, from 0 to 1.
 * At either end of the row, or when the row does not move, the wheel scrolls the page as usual.
 */
export const useHorizontalWheel = (scrollerRef: RefObject<HTMLElement | null>, itemCount: number) => {
    const [progress, setProgress] = useState(0)

    useEffect(() => {
        const scroller = scrollerRef.current
        if (!scroller) return

        const handleWheel = (event: WheelEvent) => {
            const isVertical = Math.abs(event.deltaY) > Math.abs(event.deltaX)
            if (!isVertical || event.ctrlKey || !canScrollBy(scroller, event.deltaY)) return

            const previousScrollLeft = scroller.scrollLeft
            scroller.scrollLeft += event.deltaY
            if (scroller.scrollLeft !== previousScrollLeft) event.preventDefault()
        }
        const updateProgress = () => {
            const maxScrollLeft = getMaxScrollLeft(scroller)
            setProgress(maxScrollLeft > 0 ? Math.min(scroller.scrollLeft / maxScrollLeft, 1) : 0)
        }
        const sizeObserver = new ResizeObserver(updateProgress)

        scroller.addEventListener('wheel', handleWheel, { passive: false })
        scroller.addEventListener('scroll', updateProgress, { passive: true })
        sizeObserver.observe(scroller)
        return () => {
            scroller.removeEventListener('wheel', handleWheel)
            scroller.removeEventListener('scroll', updateProgress)
            sizeObserver.disconnect()
        }
    }, [scrollerRef, itemCount])

    return progress
}
