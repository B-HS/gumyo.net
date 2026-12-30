import { crc32 } from '@shared/lib/zip/crc32'
import { concatBytes, createView, readText } from '@shared/rirekisyo/lib/photo/bytes'
import { createOrientationExif, readExifOrientation, UPRIGHT_ORIENTATION } from '@shared/rirekisyo/lib/photo/exif-orientation'

const SIGNATURE_SIZE = 8
const LENGTH_SIZE = 4
const TYPE_SIZE = 4
const CHUNK_OVERHEAD = 12
const EXIF_TYPE = 'eXIf'
const END_TYPE = 'IEND'
const REQUIRED_TYPE_PATTERN = /^[A-Z]/
const DRAWING_TYPES = new Set([
    ...['tRNS', 'gAMA', 'cHRM', 'sRGB', 'iCCP', 'cICP', 'mDCV', 'cLLI', 'sBIT', 'bKGD', 'hIST', 'pHYs', 'sPLT'],
    ...['acTL', 'fcTL', 'fdAT'],
])

const createExifChunk = (orientation: number) => {
    const content = createOrientationExif(orientation)
    const chunk = new Uint8Array(content.length + CHUNK_OVERHEAD)
    const typeEnd = LENGTH_SIZE + TYPE_SIZE
    const contentEnd = typeEnd + content.length
    chunk.set(
        Array.from(EXIF_TYPE, (character) => character.charCodeAt(0)),
        LENGTH_SIZE,
    )
    chunk.set(content, typeEnd)
    createView(chunk).setUint32(0, content.length)
    createView(chunk).setUint32(contentEnd, crc32(chunk.subarray(LENGTH_SIZE, contentEnd)))
    return chunk
}

/**
 * Keeps only the chunks that draw the picture and the orientation. Returns `null` when the bytes cannot be followed.
 */
export const removePngMetadata = (bytes: Uint8Array<ArrayBuffer>) => {
    const view = createView(bytes)
    const parts = [bytes.subarray(0, SIGNATURE_SIZE)]
    let offset = SIGNATURE_SIZE

    while (offset + CHUNK_OVERHEAD <= bytes.length) {
        const type = readText(bytes, offset + LENGTH_SIZE, TYPE_SIZE)
        const contentStart = offset + LENGTH_SIZE + TYPE_SIZE
        const contentEnd = contentStart + view.getUint32(offset)
        const chunkEnd = offset + CHUNK_OVERHEAD + view.getUint32(offset)
        if (chunkEnd > bytes.length) return null

        if (REQUIRED_TYPE_PATTERN.test(type) || DRAWING_TYPES.has(type)) parts.push(bytes.subarray(offset, chunkEnd))
        if (type === EXIF_TYPE) {
            const orientation = readExifOrientation(bytes.subarray(contentStart, contentEnd))
            if (orientation !== UPRIGHT_ORIENTATION) parts.push(createExifChunk(orientation))
        }
        if (type === END_TYPE) return concatBytes(parts)

        offset = chunkEnd
    }

    return null
}
