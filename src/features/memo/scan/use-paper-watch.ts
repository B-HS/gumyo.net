'use client'

import { type RefObject, useEffect, useEffectEvent, useState } from 'react'
import { findCorners } from '@features/memo/scan/scan-page'
import type { Quad } from '@shared/lib/document-scan/geometry'

type PaperWatchOptions = {
    videoRef: RefObject<HTMLVideoElement | null>
    isWatching: boolean
    /** Whether the photo is taken by itself once the paper lies still. */
    isAutomatic: boolean
    onStill: () => void
}

const LOOK_MS = 250
const STILL_LOOKS = 5
const STILL_SHARE = 0.02
/** How far the paper has to go before the next photo, so that the same page is not taken twice. */
const MOVED_SHARE = 0.12

const getMove = (from: Quad, to: Quad) => Math.max(...from.map(({ x, y }, index) => Math.hypot(x - (to[index]?.x ?? x), y - (to[index]?.y ?? y))))

/** Looks for paper in the view of a camera, a few times each second and only while the page is shown. */
export const usePaperWatch = ({ videoRef, isWatching, isAutomatic, onStill }: PaperWatchOptions) => {
    const [corners, setCorners] = useState<Quad | null>(null)
    const [size, setSize] = useState<{ width: number; height: number } | null>(null)

    const handleStill = useEffectEvent(onStill)

    useEffect(() => {
        if (!isWatching) return
        const seen: { last: Quad | null; taken: Quad | null; looks: number } = { last: null, taken: null, looks: 0 }
        const look = () => {
            const video = videoRef.current
            if (document.hidden || video === null || video.videoWidth === 0) return
            const found = findCorners(video, video.videoWidth, video.videoHeight)
            seen.looks = found !== null && seen.last !== null && getMove(seen.last, found) < STILL_SHARE ? seen.looks + 1 : 0
            seen.last = found
            setCorners(found)
            setSize((current) =>
                current?.width === video.videoWidth && current.height === video.videoHeight
                    ? current
                    : { width: video.videoWidth, height: video.videoHeight },
            )
            if (found === null || (seen.taken !== null && getMove(seen.taken, found) > MOVED_SHARE)) seen.taken = null
            if (!isAutomatic || found === null || seen.taken !== null || seen.looks < STILL_LOOKS) return
            seen.taken = found
            handleStill()
        }
        const timer = setInterval(look, LOOK_MS)
        return () => {
            clearInterval(timer)
            setCorners(null)
        }
    }, [videoRef, isWatching, isAutomatic])

    return { corners, size }
}
