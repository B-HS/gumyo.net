import { concatBytes, createView, readText } from '@shared/rirekisyo/lib/photo/bytes'
import { createOrientationExif, readExifOrientation, UPRIGHT_ORIENTATION, withExifPrefix } from '@shared/rirekisyo/lib/photo/exif-orientation'

const MARKER_PREFIX = 0xff
const MARKER = { START: 0xd8, END: 0xd9, SCAN: 0xda, COMMENT: 0xfe, APP0: 0xe0, APP1: 0xe1, APP2: 0xe2, APP14: 0xee, APP15: 0xef } as const
const MARKER_SIZE = 2
const LENGTH_SIZE = 2
const EXIF_NAME = 'Exif\0'
const KEPT_APP_NAMES = new Map<number, string>([
    [MARKER.APP0, 'JFIF\0'],
    [MARKER.APP2, 'ICC_PROFILE\0'],
    [MARKER.APP14, 'Adobe'],
])

const isRestart = (marker: number) => marker >= 0xd0 && marker <= 0xd7

const findScanEnd = (bytes: Uint8Array, start: number) => {
    let offset = bytes.indexOf(MARKER_PREFIX, start)
    while (offset !== -1 && offset + 1 < bytes.length) {
        const next = bytes[offset + 1]
        if (next !== 0 && next !== MARKER_PREFIX && !isRestart(next)) return offset
        offset = bytes.indexOf(MARKER_PREFIX, offset + (next === MARKER_PREFIX ? 1 : MARKER_SIZE))
    }
    return bytes.length
}

const createExifSegment = (orientation: number) => {
    const content = withExifPrefix(createOrientationExif(orientation))
    return Uint8Array.from([MARKER_PREFIX, MARKER.APP1, 0, content.length + LENGTH_SIZE, ...content])
}

/**
 * Drops everything that does not draw the picture, such as the place it was taken, and what follows its end. The orientation stays.
 * Returns `null` when the bytes cannot be followed.
 */
export const removeJpegMetadata = (bytes: Uint8Array<ArrayBuffer>) => {
    const view = createView(bytes)
    const parts: Uint8Array[] = [Uint8Array.of(MARKER_PREFIX, MARKER.START)]
    let offset = MARKER_SIZE

    while (offset + 1 < bytes.length) {
        if (bytes[offset] !== MARKER_PREFIX) return null

        const marker = bytes[offset + 1]
        if (marker === MARKER_PREFIX) {
            offset += 1
            continue
        }
        if (marker === MARKER.END) {
            parts.push(Uint8Array.of(MARKER_PREFIX, MARKER.END))
            return concatBytes(parts)
        }
        if (offset + MARKER_SIZE + LENGTH_SIZE > bytes.length) return null

        const contentStart = offset + MARKER_SIZE + LENGTH_SIZE
        const segmentEnd = offset + MARKER_SIZE + view.getUint16(offset + MARKER_SIZE)
        if (segmentEnd < contentStart || segmentEnd > bytes.length) return null

        const isApp = marker >= MARKER.APP0 && marker <= MARKER.APP15
        const keptName = KEPT_APP_NAMES.get(marker)
        const isKept = isApp ? keptName !== undefined && readText(bytes, contentStart, keptName.length) === keptName : marker !== MARKER.COMMENT
        const partEnd = marker === MARKER.SCAN ? findScanEnd(bytes, segmentEnd) : segmentEnd
        if (isKept) parts.push(bytes.subarray(offset, partEnd))

        if (marker === MARKER.APP1 && readText(bytes, contentStart, EXIF_NAME.length) === EXIF_NAME) {
            const orientation = readExifOrientation(bytes.subarray(contentStart, segmentEnd))
            if (orientation !== UPRIGHT_ORIENTATION) parts.push(createExifSegment(orientation))
        }

        offset = partEnd
    }

    return concatBytes(parts)
}
