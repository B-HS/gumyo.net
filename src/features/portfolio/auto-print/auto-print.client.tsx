'use client'

import { type FC, useEffect } from 'react'

const PRINT_DELAY_MS = 600
const IMAGE_WAIT_LIMIT_MS = 15_000

const wait = (duration: number) =>
    new Promise((resolve) => {
        setTimeout(resolve, duration)
    })

const waitForImages = () => Promise.allSettled([...document.querySelectorAll('img')].map((image) => image.decode()))

export const AutoPrint: FC = () => {
    useEffect(() => {
        let isCancelled = false

        const print = async () => {
            await wait(PRINT_DELAY_MS)
            await Promise.race([waitForImages(), wait(IMAGE_WAIT_LIMIT_MS)])
            if (!isCancelled) window.print()
        }

        void print()

        return () => {
            isCancelled = true
        }
    }, [])

    return null
}
