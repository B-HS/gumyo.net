'use client'

import { type ReactNode, useEffect, useRef, useState } from 'react'
import { cn } from '@sharpening/core/lib/cn'

export type FittedRowListProps<Item> = {
    items: readonly Item[]
    label: string
    className?: string
    /** Draws a row with a `key`. Pass `isInert` on to `ListRow`. All rows need the same height. */
    children: (item: Item, isInert: boolean) => ReactNode
}

const ROW_FIT_TOLERANCE_PX = 1
const MIN_VISIBLE_COUNT = 1

/** List as high as its place. Rows that do not fit as a whole wrap out of sight and leave the tab order. */
export const FittedRowList = <Item,>({ items, label, className, children }: FittedRowListProps<Item>) => {
    const listRef = useRef<HTMLUListElement>(null)
    const [visibleCount, setVisibleCount] = useState<number | null>(null)
    const hasItems = items.length > 0

    useEffect(() => {
        const list = listRef.current

        if (!list || !hasItems) return

        const observer = new ResizeObserver(() => {
            const rowHeight = list.firstElementChild?.getBoundingClientRect().height ?? 0
            const fittedCount = Math.floor((list.clientHeight + ROW_FIT_TOLERANCE_PX) / rowHeight)

            setVisibleCount(rowHeight > 0 ? Math.max(fittedCount, MIN_VISIBLE_COUNT) : null)
        })

        observer.observe(list)

        return () => observer.disconnect()
    }, [hasItems])

    return (
        <ul
            ref={listRef}
            data-slot='fitted-row-list'
            aria-label={label}
            className={cn('flex min-h-0 min-w-0 flex-col flex-wrap content-start overflow-hidden *:w-full *:min-w-0 *:shrink-0', className)}>
            {items.map((item, index) => children(item, visibleCount !== null && index >= visibleCount))}
        </ul>
    )
}
