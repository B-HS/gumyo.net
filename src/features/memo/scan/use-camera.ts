'use client'

import { useEffect, useRef, useState } from 'react'

export type CameraStatus = 'starting' | 'ready' | 'refused' | 'missing'

const REFUSED = 'NotAllowedError'
const WANTED: MediaStreamConstraints = { video: { facingMode: { ideal: 'environment' }, width: { ideal: 2560 }, height: { ideal: 1920 } } }

/** Shows the camera on the back of the device in a `video`, and lets it go afterwards. */
export const useCamera = () => {
    const videoRef = useRef<HTMLVideoElement>(null)
    const [status, setStatus] = useState<CameraStatus>('starting')

    useEffect(() => {
        const video = videoRef.current
        if (video === null) return
        const work: { isStopped: boolean; stream: MediaStream | null } = { isStopped: false, stream: null }
        const stop = () => work.stream?.getTracks().forEach((track) => track.stop())
        const start = async () => {
            work.stream = await navigator.mediaDevices.getUserMedia(WANTED)
            if (work.isStopped) return stop()
            video.srcObject = work.stream
            await video.play()
            if (!work.isStopped) setStatus('ready')
        }
        start().catch((error: unknown) => {
            if (!work.isStopped) setStatus(error instanceof DOMException && error.name === REFUSED ? 'refused' : 'missing')
        })
        return () => {
            work.isStopped = true
            stop()
        }
    }, [])

    return { videoRef, status }
}
