'use client'

import { type FC, useEffect } from 'react'

const PRINT_DELAY_MS = 600
const IMAGE_WAIT_LIMIT_MS = 15_000
const MAX_LOADING_IMAGES = 8

const wait = (duration: number) =>
    new Promise((resolve) => {
        setTimeout(resolve, duration)
    })

const loadImages = () => {
    const images = [...document.querySelectorAll('img')].values()

    const loadNextImages = async () => {
        for (const image of images) {
            image.loading = 'eager'
            await Promise.allSettled([image.decode()])
        }
    }

    return Promise.all(Array.from({ length: MAX_LOADING_IMAGES }, loadNextImages))
}

/** Loads the lazy images of the page a few at a time and then opens the print dialog. */
export const AutoPrint: FC = () => {
    useEffect(() => {
        let isCancelled = false

        const print = async () => {
            await wait(PRINT_DELAY_MS)
            await Promise.race([loadImages(), wait(IMAGE_WAIT_LIMIT_MS)])
            if (!isCancelled) window.print()
        }

        void print()

        return () => {
            isCancelled = true
        }
    }, [])

    return null
}
