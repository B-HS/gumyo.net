'use client'

import { useEffect, useImperativeHandle, useRef, type ComponentProps, type FC, type FocusEvent } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { REDUCED_MOTION_MEDIA_QUERY } from '@shared/constants/media-query'
import { BAR_SCROLL_CLASS } from '@shared/ui/bar-cell-class.constant'
import { revealFocusedCell } from '@shared/ui/cell-focus'

export type BarStripProps = ComponentProps<'div'>

const ACTIVE_CELL_SELECTOR = '[aria-current], [data-state=active], [data-state=on], [aria-pressed=true]'
const ACTIVE_CELL_ATTRIBUTES = ['aria-current', 'data-state', 'aria-pressed']

const centerCell = (strip: HTMLElement, cell: Element, behavior: ScrollBehavior) => {
    const stripRect = strip.getBoundingClientRect()
    const cellRect = cell.getBoundingClientRect()
    if (cellRect.left >= stripRect.left && cellRect.right <= stripRect.right) return

    const offset = cellRect.left + cellRect.width / 2 - (stripRect.left + stripRect.width / 2)
    const isInstant = window.matchMedia(REDUCED_MOTION_MEDIA_QUERY).matches
    strip.scrollTo({ left: strip.scrollLeft + offset, behavior: isInstant ? 'instant' : behavior })
}

export const BarStrip: FC<BarStripProps> = ({ ref, className, onFocus, ...props }) => {
    const stripRef = useRef<HTMLDivElement>(null)

    const handleFocus = (event: FocusEvent<HTMLDivElement>) => {
        onFocus?.(event)
        revealFocusedCell(event)
    }

    useImperativeHandle<HTMLDivElement | null, HTMLDivElement | null>(ref, () => stripRef.current, [])

    useEffect(() => {
        const strip = stripRef.current
        if (!strip) return

        let activeCell = strip.querySelector(ACTIVE_CELL_SELECTOR)
        const showActiveCell = (behavior: ScrollBehavior) => {
            if (activeCell) centerCell(strip, activeCell, behavior)
        }

        showActiveCell('instant')
        const cellObserver = new MutationObserver(() => {
            const nextCell = strip.querySelector(ACTIVE_CELL_SELECTOR)
            if (nextCell === activeCell) return

            activeCell = nextCell
            showActiveCell('smooth')
        })
        const sizeObserver = new ResizeObserver(() => showActiveCell('instant'))
        cellObserver.observe(strip, { subtree: true, childList: true, attributeFilter: ACTIVE_CELL_ATTRIBUTES })
        sizeObserver.observe(strip)
        return () => {
            cellObserver.disconnect()
            sizeObserver.disconnect()
        }
    }, [])

    return <div data-slot='bar-strip' {...props} ref={stripRef} onFocus={handleFocus} className={cn('flex min-w-0', BAR_SCROLL_CLASS, className)} />
}
