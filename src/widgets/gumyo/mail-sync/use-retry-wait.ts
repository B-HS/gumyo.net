'use client'

import { useEffect, useState } from 'react'
import { isApiError } from '@shared/api/api-error'
import { getRetrySeconds } from '@shared/api/retry-wait'

const TICK_MS = 1000

const readRetrySeconds = (error: unknown) => (isApiError(error) ? (getRetrySeconds(error.details) ?? 0) : 0)

/** Counts down the seconds until a request that the hub refused with 429 or 503 may be sent again. Pass every failure to `startWait`. */
export const useRetryWait = () => {
    const [deadline, setDeadline] = useState<number | null>(null)
    const [waitSeconds, setWaitSeconds] = useState(0)

    const startWait = (error: unknown) => {
        const seconds = readRetrySeconds(error)
        setWaitSeconds(seconds)
        setDeadline(seconds === 0 ? null : Date.now() + seconds * TICK_MS)
    }

    useEffect(() => {
        if (deadline === null) return

        const timer = setInterval(() => {
            const seconds = Math.max(0, Math.ceil((deadline - Date.now()) / TICK_MS))
            setWaitSeconds(seconds)
            if (seconds === 0) setDeadline(null)
        }, TICK_MS)
        return () => clearInterval(timer)
    }, [deadline])

    return { waitSeconds, startWait }
}
