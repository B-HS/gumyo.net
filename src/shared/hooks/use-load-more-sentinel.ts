'use client'

import { useEffect, useEffectEvent, useRef } from 'react'

type LoadMoreSentinelOptions = { isEnabled: boolean; onLoadMore: () => void }

export const useLoadMoreSentinel = ({ isEnabled, onLoadMore }: LoadMoreSentinelOptions) => {
    const sentinelRef = useRef<HTMLDivElement>(null)

    const handleIntersect = useEffectEvent((entries: IntersectionObserverEntry[]) => {
        if (entries.at(-1)?.isIntersecting) onLoadMore()
    })

    useEffect(() => {
        const sentinel = sentinelRef.current
        if (sentinel === null || !isEnabled) return

        const observer = new IntersectionObserver((entries) => handleIntersect(entries))
        observer.observe(sentinel)
        return () => observer.disconnect()
    }, [isEnabled])

    return sentinelRef
}
