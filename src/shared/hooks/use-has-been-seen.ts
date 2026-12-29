'use client'

import { useEffect, useState } from 'react'

const isObserverMissing = () => typeof IntersectionObserver === 'undefined'

/** Tells when an element has first come onto the screen, so that it loads nothing before. Without `IntersectionObserver` every element counts as seen. */
export const useHasBeenSeen = () => {
    const [element, setElement] = useState<Element | null>(null)
    const [hasBeenSeen, setHasBeenSeen] = useState(false)

    useEffect(() => {
        if (element === null || hasBeenSeen || isObserverMissing()) return
        const observer = new IntersectionObserver((entries) => setHasBeenSeen((isSeen) => isSeen || entries.some((entry) => entry.isIntersecting)))
        observer.observe(element)
        return () => observer.disconnect()
    }, [element, hasBeenSeen])

    return { ref: setElement, hasBeenSeen: hasBeenSeen || isObserverMissing() }
}
