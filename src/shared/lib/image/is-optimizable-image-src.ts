import { z } from 'zod'
import { PUBLIC_FILE_HOSTS } from '@shared/constants/remote-image-hosts'
import { createEnv } from '@shared/server/create-env'

const REMOTE_IMAGE_PROTOCOL = 'https:'
const DEV_IMAGE_PROTOCOL = /^https?$/

const getImageEnv = createEnv('', {
    IMAGE_DEV_ORIGIN: z
        .url({ protocol: DEV_IMAGE_PROTOCOL })
        .transform((url) => new URL(url).origin)
        .optional()
        .catch(undefined),
})

/**
 * Tells whether `next/image` may optimize the source, mirroring `images.remotePatterns` in next.config.ts.
 * Only absolute URLs without a query on an allowed host pass. Everything else must be drawn as a plain `<img>`.
 * The local verification origin (`IMAGE_DEV_ORIGIN`) is readable on the server only.
 * @param src - image URL as written in the content
 */
export const isOptimizableImageSrc = (src: string) => {
    if (!URL.canParse(src)) return false

    const { protocol, hostname, origin, search } = new URL(src)
    if (search) return false
    if (protocol === REMOTE_IMAGE_PROTOCOL && PUBLIC_FILE_HOSTS.includes(hostname)) return true

    return origin === getImageEnv().IMAGE_DEV_ORIGIN
}
