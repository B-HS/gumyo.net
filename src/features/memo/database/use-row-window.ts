'use client'

import { type RefObject, useEffect, useEffectEvent, useRef, useState } from 'react'

export const ROW_HEIGHT_PX = 36

const OVERSCAN_PX = 12 * ROW_HEIGHT_PX
const STEP = 6
/** Shown before the browser has measured anything. */
const FIRST_COUNT = 60

type RowWindow = {
    start: number
    end: number
    /** How much room the rows before and after take that are not drawn. */
    before: number
    after: number
}

const isSameWindow = (left: RowWindow, right: RowWindow) =>
    left.start === right.start && left.end === right.end && left.before === right.before && left.after === right.after

const sum = (heights: readonly number[]) => heights.reduce((total, height) => total + height, 0)

/**
 * Tells which of many rows are near the part that can be seen, wherever the scrolling happens. With `hasOwnHeights` the rows are as high
 * as what is in them, which is only known of those that were drawn once. Their elements have the id as `data-row-id`.
 */
export const useRowWindow = (bodyRef: RefObject<HTMLElement | null>, rowIds: readonly string[], hasOwnHeights = false) => {
    const heightsRef = useRef(new Map<string, number>())
    const [shown, setShown] = useState<RowWindow>({ start: 0, end: FIRST_COUNT, before: 0, after: 0 })

    const count = rowIds.length

    const getHeight = (index: number) => (hasOwnHeights ? (heightsRef.current.get(rowIds[index] ?? '') ?? ROW_HEIGHT_PX) : ROW_HEIGHT_PX)

    const listHeights = () => rowIds.map((_, index) => getHeight(index))

    const measureRows = (body: HTMLElement) =>
        body.querySelectorAll('[data-row-id]').forEach((row) => {
            const { height } = row.getBoundingClientRect()
            if (height > 0) heightsRef.current.set(row.getAttribute('data-row-id') ?? '', height)
        })

    const measure = () => {
        const body = bodyRef.current
        if (body === null) return
        const { top, height } = body.getBoundingClientRect()
        if (height === 0) return
        if (hasOwnHeights) measureRows(body)
        const heights = listHeights()
        const place = { index: 0, offset: 0 }
        const passUntil = (edge: number) => {
            while (place.index < count && place.offset + (heights[place.index] ?? 0) < edge) {
                place.offset += heights[place.index] ?? 0
                place.index += 1
            }
            return place.index
        }
        const start = Math.floor(passUntil(-top - OVERSCAN_PX) / STEP) * STEP
        const end = (Math.floor(passUntil(window.innerHeight - top + OVERSCAN_PX) / STEP) + 1) * STEP
        const next = { start, end, before: sum(heights.slice(0, start)), after: sum(heights.slice(end)) }
        setShown((former) => (isSameWindow(former, next) ? former : next))
    }

    const measureLast = useEffectEvent(measure)

    useEffect(() => {
        const body = bodyRef.current
        if (body === null) return
        const frame: { id: number } = { id: 0 }

        const measureSoon = () => {
            frame.id ||= requestAnimationFrame(() => {
                frame.id = 0
                measureLast()
            })
        }
        const observer = hasOwnHeights && typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measureSoon) : null

        measureSoon()
        observer?.observe(body)
        window.addEventListener('scroll', measureSoon, { capture: true, passive: true })
        window.addEventListener('resize', measureSoon)
        return () => {
            cancelAnimationFrame(frame.id)
            observer?.disconnect()
            window.removeEventListener('scroll', measureSoon, { capture: true })
            window.removeEventListener('resize', measureSoon)
        }
    }, [bodyRef, count, hasOwnHeights])

    const start = Math.min(shown.start, Math.max(0, count - 1))
    const end = Math.min(shown.end, count)
    const isMeasured = hasOwnHeights && shown.before + shown.after > 0
    return {
        start,
        end,
        before: isMeasured ? shown.before : start * ROW_HEIGHT_PX,
        after: isMeasured && end < count ? shown.after : (count - end) * ROW_HEIGHT_PX,
        /** Only for events, because it asks what was measured last. */
        getOffset: (index: number) => sum(listHeights().slice(0, index)),
    }
}
