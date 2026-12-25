import { concatBytes, createView, readText } from '@shared/rirekisyo/lib/photo/bytes'
import { createOrientationExif, readExifOrientation, UPRIGHT_ORIENTATION } from '@shared/rirekisyo/lib/photo/exif-orientation'

const RIFF_HEADER_SIZE = 12
const RIFF_LENGTH_OFFSET = 4
const CHUNK_HEADER_SIZE = 8
const TYPE_SIZE = 4
const FEATURE_TYPE = 'VP8X'
const EXIF_TYPE = 'EXIF'
const EXIF_FLAG = 0x08
const XMP_FLAG = 0x04
const DRAWING_TYPES = new Set(['VP8 ', 'VP8L', 'ALPH', 'ANIM', 'ANMF', 'ICCP'])

const createExifChunk = (orientation: number) => {
    const content = createOrientationExif(orientation)
    const header = new Uint8Array(CHUNK_HEADER_SIZE)
    header.set(Array.from(EXIF_TYPE, (character) => character.charCodeAt(0)))
    createView(header).setUint32(TYPE_SIZE, content.length, true)
    return concatBytes([header, content])
}

const withFeatureFlags = (chunk: Uint8Array, hasExif: boolean) => {
    const copy = chunk.slice()
    copy[CHUNK_HEADER_SIZE] = (copy[CHUNK_HEADER_SIZE] & ~(EXIF_FLAG | XMP_FLAG)) | (hasExif ? EXIF_FLAG : 0)
    return copy
}

/**
 * Keeps only the chunks that draw the picture and the orientation. Returns `null` when the bytes cannot be followed.
 */
export const removeWebpMetadata = (bytes: Uint8Array<ArrayBuffer>) => {
    const view = createView(bytes)
    const chunks: { type: string; bytes: Uint8Array }[] = []
    const fileEnd = Math.min(bytes.length, view.getUint32(RIFF_LENGTH_OFFSET, true) + CHUNK_HEADER_SIZE)
    let orientation = UPRIGHT_ORIENTATION
    let offset = RIFF_HEADER_SIZE

    while (offset + CHUNK_HEADER_SIZE <= fileEnd) {
        const type = readText(bytes, offset, TYPE_SIZE)
        const contentStart = offset + CHUNK_HEADER_SIZE
        const contentLength = view.getUint32(offset + TYPE_SIZE, true)
        const contentEnd = contentStart + contentLength
        if (contentEnd > fileEnd) return null

        const chunkEnd = Math.min(contentEnd + (contentLength % 2), fileEnd)
        if (type === EXIF_TYPE) orientation = readExifOrientation(bytes.subarray(contentStart, contentEnd))
        if (type === FEATURE_TYPE || DRAWING_TYPES.has(type)) chunks.push({ type, bytes: bytes.subarray(offset, chunkEnd) })
        offset = chunkEnd
    }
    if (chunks.length === 0) return null

    const isTurned = orientation !== UPRIGHT_ORIENTATION
    const cleaned = concatBytes([
        bytes.subarray(0, RIFF_HEADER_SIZE),
        ...chunks.map((chunk) => (chunk.type === FEATURE_TYPE ? withFeatureFlags(chunk.bytes, isTurned) : chunk.bytes)),
        ...(isTurned ? [createExifChunk(orientation)] : []),
    ])
    createView(cleaned).setUint32(RIFF_LENGTH_OFFSET, cleaned.length - CHUNK_HEADER_SIZE, true)
    return cleaned
}
