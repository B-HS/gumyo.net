'use client'

import { type FC, type RefObject, useEffect, useState } from 'react'

type ScrollThumbProps = { containerRef: RefObject<HTMLElement | null> }

const FULL_PERCENT = 100
const MIN_THUMB_PERCENT = 10
const HIDE_DELAY_MS = 1000

const measureThumb = ({ clientHeight, scrollHeight, scrollTop }: HTMLElement) => {
    const scrollableHeight = scrollHeight - clientHeight
    if (scrollableHeight <= 0) return null

    const height = Math.max((clientHeight / scrollHeight) * FULL_PERCENT, MIN_THUMB_PERCENT)
    const progress = Math.min(Math.max(scrollTop / scrollableHeight, 0), 1)
    return { height, top: progress * (FULL_PERCENT - height) }
}

/** Shows how far `containerRef` is scrolled, for one second after each scroll. It cannot be dragged. Place it in a `relative` parent of the container. */
export const ScrollThumb: FC<ScrollThumbProps> = ({ containerRef }) => {
    const [thumb, setThumb] = useState<ReturnType<typeof measureThumb>>(null)
    const [isVisible, setIsVisible] = useState(false)

    useEffect(() => {
        const container = containerRef.current
        if (!container) return

        let frameId = 0
        let hideTimer: ReturnType<typeof setTimeout> | undefined

        const update = () => {
            cancelAnimationFrame(frameId)
            frameId = requestAnimationFrame(() => setThumb(measureThumb(container)))
        }

        const handleScroll = () => {
            update()
            setIsVisible(true)
            clearTimeout(hideTimer)
            hideTimer = setTimeout(() => setIsVisible(false), HIDE_DELAY_MS)
        }

        update()
        container.addEventListener('scroll', handleScroll)
        const resizeObserver = new ResizeObserver(update)
        resizeObserver.observe(container)

        return () => {
            container.removeEventListener('scroll', handleScroll)
            resizeObserver.disconnect()
            cancelAnimationFrame(frameId)
            clearTimeout(hideTimer)
        }
    }, [containerRef])

    if (!thumb) return null

    return (
        <div data-slot='scroll-thumb' aria-hidden='true' className='pointer-events-none absolute inset-y-0 inset-e-0 z-10 w-2.5'>
            <div
                className='absolute inset-e-0.5 w-1.5 rounded-[var(--sp-radius-thumb)] bg-foreground/35 transition-opacity duration-150 ease-standard'
                style={{ height: `${thumb.height}%`, top: `${thumb.top}%`, opacity: isVisible ? 1 : 0 }}
            />
        </div>
    )
}
