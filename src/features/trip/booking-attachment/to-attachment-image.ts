import { getImageProps } from 'next/image'
import type { AttachmentImage } from '@features/attachment-images/attachment-images'

const THUMBNAIL_SIZES = '(min-width: 640px) 128px, 25vw'
const TRAILING_SLASHES = /\/+$/

type AttachmentSource = { id: string; url: string; label: string | null }
type AttachmentImageOptions = { storageBaseUrl: string | null; fallbackName: string }

const isStoredImage = (url: string, storageBaseUrl: string | null) => {
    if (!storageBaseUrl || !URL.canParse(url) || !URL.canParse(storageBaseUrl)) return false

    const image = new URL(url)
    const storage = new URL(storageBaseUrl)
    return image.origin === storage.origin && image.search === '' && image.pathname.startsWith(`${storage.pathname.replace(TRAILING_SLASHES, '')}/`)
}

const getThumbnail = (url: string) => {
    const { src, srcSet, sizes, loading, decoding } = getImageProps({ src: url, alt: '', fill: true, sizes: THUMBNAIL_SIZES }).props
    return { src, srcSet, sizes, loading, decoding }
}

/**
 * Turns a booking attachment into an image of `AttachmentImages`. Only an image in the trip storage gets an optimized thumbnail.
 * @param options.storageBaseUrl - public address of the trip storage, the same as in `images.remotePatterns`
 */
export const toAttachmentImage = (
    { id, url, label }: AttachmentSource,
    { storageBaseUrl, fallbackName }: AttachmentImageOptions,
): AttachmentImage => ({
    id,
    url,
    name: label || fallbackName,
    thumbnail: isStoredImage(url, storageBaseUrl) ? getThumbnail(url) : undefined,
})
