import { detectImageMime } from '@shared/lib/image-file'
import { readText } from '@shared/rirekisyo/lib/photo/bytes'
import { removeGifMetadata } from '@shared/rirekisyo/lib/photo/remove-gif-metadata'
import { removeHeifMetadata } from '@shared/rirekisyo/lib/photo/remove-heif-metadata'
import { removeJpegMetadata } from '@shared/rirekisyo/lib/photo/remove-jpeg-metadata'
import { removePngMetadata } from '@shared/rirekisyo/lib/photo/remove-png-metadata'
import { removeSvgMetadata } from '@shared/rirekisyo/lib/photo/remove-svg-metadata'
import { removeWebpMetadata } from '@shared/rirekisyo/lib/photo/remove-webp-metadata'

const HEIF_MARK = { TEXT: 'ftyp', OFFSET: 4 } as const
const BITMAP_MARK = 'BM'

const removeMetadata = (bytes: Uint8Array<ArrayBuffer>) => {
    const mime = detectImageMime(bytes)
    if (mime === 'image/jpeg') return removeJpegMetadata(bytes)
    if (mime === 'image/png') return removePngMetadata(bytes)
    if (mime === 'image/webp') return removeWebpMetadata(bytes)
    if (mime === 'image/gif') return removeGifMetadata(bytes)
    if (readText(bytes, HEIF_MARK.OFFSET, HEIF_MARK.TEXT.length) === HEIF_MARK.TEXT) return removeHeifMetadata(bytes)

    return readText(bytes, 0, BITMAP_MARK.length) === BITMAP_MARK ? bytes : removeSvgMetadata(bytes)
}

const toDataUrl = (blob: Blob) =>
    new Promise<string>((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(String(reader.result))
        reader.onerror = () => reject(reader.error)
        reader.readAsDataURL(blob)
    })

/**
 * Reads a chosen picture as the data URL that a document stores. The pixels and the format stay as they are, but what a camera or an editor noted beside the picture, such as the place, is gone.
 * The bytes decide the format, not the type that the browser reports. Returns `null` for a file that cannot be followed and for other formats, such as TIFF.
 */
export const readPhotoFile = async (file: File) => {
    try {
        const bytes = removeMetadata(new Uint8Array(await file.arrayBuffer()))
        return bytes === null ? null : await toDataUrl(new Blob([bytes], { type: file.type }))
    } catch {
        return null
    }
}
