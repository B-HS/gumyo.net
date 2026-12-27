import { OPTIMIZED_IMAGE_MAX_PIXELS } from '@shared/constants/optimized-image'

const ANIMATED_MIME = 'image/gif'
const JPEG_MIME = 'image/jpeg'
const TRANSPARENT_MIME = 'image/webp'
const OUTPUT_QUALITY = 0.9

const readImage = async (file: File) => {
    try {
        return await createImageBitmap(file)
    } catch {
        return null
    }
}

/**
 * Makes an image smaller that `next/image` could not, so that nobody downloads the original. Everything else comes back as it is, also a GIF, which
 * would stop moving, an image that the browser cannot read, and one that would not get smaller.
 */
export const shrinkImageFile = async (file: File, maxPixels = OPTIMIZED_IMAGE_MAX_PIXELS) => {
    if (file.type === ANIMATED_MIME) return file
    const image = await readImage(file)
    if (image === null) return file

    const scale = Math.sqrt(maxPixels / (image.width * image.height))
    if (scale >= 1) {
        image.close()
        return file
    }

    const canvas = document.createElement('canvas')
    canvas.width = Math.floor(image.width * scale)
    canvas.height = Math.floor(image.height * scale)
    canvas.getContext('2d')?.drawImage(image, 0, 0, canvas.width, canvas.height)
    image.close()

    const { promise, resolve } = Promise.withResolvers<Blob | null>()
    canvas.toBlob(resolve, file.type === JPEG_MIME ? JPEG_MIME : TRANSPARENT_MIME, OUTPUT_QUALITY)
    const blob = await promise
    return blob === null || blob.size >= file.size ? file : new File([blob], file.name, { type: blob.type })
}
