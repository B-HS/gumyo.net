'use client'

import { type RefObject, useEffect } from 'react'
import { BARS_HEIGHT_VARIABLE } from '@shared/storage/constants/site'

/** Tells the toaster the height of the bars at the top of the screen, so that a toast never covers their buttons. */
export const useToastOffset = (barsRef: RefObject<HTMLElement | null>) => {
    useEffect(() => {
        const bars = barsRef.current
        if (!bars) return

        const { style } = document.documentElement
        const observer = new ResizeObserver(() => style.setProperty(BARS_HEIGHT_VARIABLE, `${bars.offsetHeight}px`))
        observer.observe(bars)

        return () => {
            observer.disconnect()
            style.removeProperty(BARS_HEIGHT_VARIABLE)
        }
    }, [barsRef])
}
