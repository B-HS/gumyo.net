'use client'

import { useEffect } from 'react'
import { useMemoState, useMemoStore } from '@features/memo/memo-store/use-memo-store'
import { useMediaQuery } from '@shared/hooks/use-media-query'

const MS_PER_MINUTE = 60_000
const PHONE_MEDIA_QUERY = '(pointer: coarse) and (max-width: 47.99rem)'
const IDLE_MS = { desktop: 8 * MS_PER_MINUTE, phone: 3 * MS_PER_MINUTE } as const
const SIGNS_OF_LIFE = ['pointerdown', 'keydown', 'wheel', 'touchmove'] as const

/** Closes the locked memos when nobody has touched the screen for some minutes. A device that has slept in the meantime closes them when it wakes. */
export const useIdleLock = () => {
    const { vault } = useMemoStore()
    const isOpen = useMemoState().vault.openIds.size > 0
    const isPhone = useMediaQuery(PHONE_MEDIA_QUERY)
    const idleMs = isPhone ? IDLE_MS.phone : IDLE_MS.desktop

    useEffect(() => {
        if (!isOpen) return
        const idle: { since: number; timer: ReturnType<typeof setTimeout> | undefined } = { since: Date.now(), timer: undefined }

        const check = () => {
            clearTimeout(idle.timer)
            const left = idle.since + idleMs - Date.now()
            if (left > 0) idle.timer = setTimeout(check, left)
            else void vault.close()
        }
        const handleLife = () => {
            if (Date.now() - idle.since >= idleMs) check()
            else idle.since = Date.now()
        }

        check()
        SIGNS_OF_LIFE.forEach((type) => window.addEventListener(type, handleLife, { capture: true, passive: true }))
        document.addEventListener('visibilitychange', check)
        return () => {
            clearTimeout(idle.timer)
            SIGNS_OF_LIFE.forEach((type) => window.removeEventListener(type, handleLife, { capture: true }))
            document.removeEventListener('visibilitychange', check)
        }
    }, [vault, isOpen, idleMs])
}
