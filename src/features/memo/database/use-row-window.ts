'use client'

import { type RefObject, useEffect, useState } from 'react'

export const ROW_HEIGHT_PX = 36

const OVERSCAN = 12
const STEP = 6
/** Shown before the browser has measured anything. */
const FIRST_COUNT = 60

const roundDown = (value: number) => Math.floor(value / STEP) * STEP

/** Tells which of many rows of the same height are near the part that can be seen, wherever the scrolling happens. */
export const useRowWindow = (bodyRef: RefObject<HTMLElement | null>, count: number) => {
    const [range, setRange] = useState({ start: 0, end: FIRST_COUNT })

    useEffect(() => {
        const body = bodyRef.current
        if (body === null) return
        const frame: { id: number } = { id: 0 }

        const measure = () => {
            frame.id = 0
            const { top, height } = body.getBoundingClientRect()
            if (height === 0) return
            const start = Math.max(0, roundDown(-top / ROW_HEIGHT_PX) - OVERSCAN)
            const end = roundDown((window.innerHeight - top) / ROW_HEIGHT_PX) + STEP + OVERSCAN
            setRange((former) => (former.start === start && former.end === end ? former : { start, end }))
        }
        const measureSoon = () => {
            frame.id ||= requestAnimationFrame(measure)
        }

        measureSoon()
        window.addEventListener('scroll', measureSoon, { capture: true, passive: true })
        window.addEventListener('resize', measureSoon)
        return () => {
            cancelAnimationFrame(frame.id)
            window.removeEventListener('scroll', measureSoon, { capture: true })
            window.removeEventListener('resize', measureSoon)
        }
    }, [bodyRef, count])

    return { start: Math.min(range.start, Math.max(0, count - 1)), end: Math.min(range.end, count) }
}
