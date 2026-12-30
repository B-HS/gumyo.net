'use client'

import { useEffect, useState } from 'react'

const isObserverMissing = () => typeof IntersectionObserver === 'undefined'

type HasBeenSeenOptions = {
    /** How far around the visible part an element already counts, as the `rootMargin` of `IntersectionObserver`. */
    margin?: string
    /** Finds what scrolls around the element. Without it the window counts. Pass a function that does not change between renders. */
    findRoot?: (element: Element) => Element | null
}

/** Tells when an element has first come onto the screen, so that it loads nothing before. Without `IntersectionObserver` every element counts as seen. */
export const useHasBeenSeen = ({ margin, findRoot }: HasBeenSeenOptions = {}) => {
    const [element, setElement] = useState<Element | null>(null)
    const [hasBeenSeen, setHasBeenSeen] = useState(false)

    useEffect(() => {
        if (element === null || hasBeenSeen || isObserverMissing()) return
        const observer = new IntersectionObserver((entries) => setHasBeenSeen((isSeen) => isSeen || entries.some((entry) => entry.isIntersecting)), {
            root: findRoot?.(element),
            rootMargin: margin,
        })
        observer.observe(element)
        return () => observer.disconnect()
    }, [element, hasBeenSeen, margin, findRoot])

    return { ref: setElement, hasBeenSeen: hasBeenSeen || isObserverMissing() }
}
