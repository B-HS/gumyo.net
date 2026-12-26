'use client'

import { type ComponentProps, type FC, type PropsWithChildren, useEffect, useRef, useState } from 'react'
import { findScrollRoot } from '@shared/rbms/lib/find-scroll-root'

export type DeferredMountProps = PropsWithChildren<
    Pick<ComponentProps<'div'>, 'className' | 'style'> & {
        /** For what the first screen shows. The server draws it too. */
        isInitiallyMounted?: boolean
    }
>

const PRELOAD_MARGIN = '1200px 0px'

/**
 * Draws its content once it comes near the visible area. Until then an empty place stands there.
 * Give that place the exact height of the content with `className` or `style`, or jumps to a `#` address and the scroll bar are off.
 */
export const DeferredMount: FC<DeferredMountProps> = ({ isInitiallyMounted = false, className, style, children }) => {
    const placeRef = useRef<HTMLDivElement>(null)
    const [isMounted, setIsMounted] = useState(isInitiallyMounted)

    useEffect(() => {
        const place = placeRef.current
        if (isMounted || !place) return

        const observer = new IntersectionObserver(
            (entries) => {
                if (entries.some(({ isIntersecting }) => isIntersecting)) setIsMounted(true)
            },
            { root: findScrollRoot(place), rootMargin: PRELOAD_MARGIN },
        )
        observer.observe(place)

        return () => observer.disconnect()
    }, [isMounted])

    if (isMounted) return children

    return <div ref={placeRef} data-slot='deferred-mount' aria-hidden='true' className={className} style={style} />
}
