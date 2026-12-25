import { concatBytes, readText } from '@shared/rirekisyo/lib/photo/bytes'

const HEADER_SIZE = 13
const HEADER_FLAGS_OFFSET = 10
const FRAME_HEADER_SIZE = 10
const FRAME_FLAGS_OFFSET = 9
const COLOR_TABLE_FLAG = 0x80
const COLOR_TABLE_SIZE_MASK = 7
const COLOR_SIZE = 3
const CODE_SIZE_LENGTH = 1
const EXTENSION_HEADER_SIZE = 2
const BLOCK = { EXTENSION: 0x21, FRAME: 0x2c, END: 0x3b } as const
const EXTENSION = { TEXT: 0x01, CONTROL: 0xf9, APPLICATION: 0xff } as const
const APPLICATION_NAME_SIZE = 11
const DRAWING_APPLICATIONS = ['NETSCAPE2.0', 'ANIMEXTS1.0', 'ICCRGBG1012']

const getColorTableSize = (flags: number) => (flags & COLOR_TABLE_FLAG ? COLOR_SIZE * 2 ** ((flags & COLOR_TABLE_SIZE_MASK) + 1) : 0)

const findDataEnd = (bytes: Uint8Array, start: number) => {
    let offset = start
    while (offset < bytes.length && bytes[offset] !== 0) offset += bytes[offset] + 1
    return offset + 1
}

const isDrawingExtension = (bytes: Uint8Array, offset: number) => {
    const label = bytes[offset + 1]
    if (label !== EXTENSION.APPLICATION) return label === EXTENSION.TEXT || label === EXTENSION.CONTROL
    return DRAWING_APPLICATIONS.includes(readText(bytes, offset + EXTENSION_HEADER_SIZE + 1, APPLICATION_NAME_SIZE))
}

/**
 * Drops the comments, XMP and what follows the end of a GIF. Its frames and how often they repeat stay. Returns `null` when the bytes cannot be followed.
 */
export const removeGifMetadata = (bytes: Uint8Array<ArrayBuffer>) => {
    let offset = HEADER_SIZE + getColorTableSize(bytes[HEADER_FLAGS_OFFSET])
    const parts = [bytes.subarray(0, offset)]

    while (offset < bytes.length) {
        const block = bytes[offset]
        if (block === BLOCK.END) return concatBytes([...parts, Uint8Array.of(BLOCK.END)])
        if (block !== BLOCK.EXTENSION && block !== BLOCK.FRAME) return null

        const dataStart =
            block === BLOCK.FRAME
                ? offset + FRAME_HEADER_SIZE + getColorTableSize(bytes[offset + FRAME_FLAGS_OFFSET]) + CODE_SIZE_LENGTH
                : offset + EXTENSION_HEADER_SIZE
        const end = findDataEnd(bytes, dataStart)
        if (end > bytes.length) return null

        if (block === BLOCK.FRAME || isDrawingExtension(bytes, offset)) parts.push(bytes.subarray(offset, end))
        offset = end
    }

    return null
}
