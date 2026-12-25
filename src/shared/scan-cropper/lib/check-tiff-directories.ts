import { ImageLoadError } from '@shared/scan-cropper/lib/errors'

const HEADER_BYTES = 8
const ENTRY_BYTES = 12
const DIRECTORY_FRAME_BYTES = 6
const INLINE_VALUE_BYTES = 4
const MAX_READ_RATIO = 4
const LITTLE_ENDIAN_MARK = 0x49
const VALUE_BYTES = new Map([
    [1, 1],
    [2, 1],
    [3, 2],
    [4, 4],
    [5, 8],
    [7, 1],
    [8, 2],
    [9, 4],
    [10, 8],
    [11, 4],
    [12, 8],
])
const SHORT_TYPE = 3
const LONG_TYPE = 4
const DIRECTORY_TAGS: readonly number[] = [330, 34665]
const MAKER_NOTE_TAG = 37500
const PRIVATE_DATA_TAG = 50740
const MAX_NESTED_ENTRY_COUNT = 300
const NIKON_MARK = [...'Nikon'].map((character) => character.charCodeAt(0))
const NIKON_HEADER_BYTES = 10

/**
 * Follows the directories of a TIFF file the way UTIF does and throws `tiff-failed` when they add up to far more than the file holds.
 * UTIF never returns from a directory that leads back to itself, and it reads as many values as a broken entry claims to have.
 */
export const checkTiffDirectories = (bytes: Uint8Array) => {
    const isLittleEndian = bytes[0] === LITTLE_ENDIAN_MARK && bytes[1] === LITTLE_ENDIAN_MARK
    let remainingBytes = bytes.length * MAX_READ_RATIO

    const readByte = (offset: number) => bytes[offset] ?? 0

    const readShort = (offset: number) =>
        isLittleEndian ? readByte(offset) + readByte(offset + 1) * 0x100 : readByte(offset) * 0x100 + readByte(offset + 1)

    const readLong = (offset: number) =>
        isLittleEndian ? readShort(offset) + readShort(offset + 2) * 0x10000 : readShort(offset) * 0x10000 + readShort(offset + 2)

    const spend = (byteCount: number) => {
        remainingBytes -= byteCount
        if (remainingBytes < 0) throw new ImageLoadError('tiff-failed')
    }

    const checkNestedDirectory = (offset: number) => {
        if (readShort(offset) < MAX_NESTED_ENTRY_COUNT) checkDirectory(offset)
    }

    const checkEntry = (entry: number) => {
        const tag = readShort(entry)
        const type = readShort(entry + 2)
        const count = readLong(entry + 4)
        const byteCount = (VALUE_BYTES.get(type) ?? 0) * count
        const target = readLong(entry + 8)
        const valueStart = byteCount > INLINE_VALUE_BYTES ? target : entry + 8

        spend(ENTRY_BYTES + byteCount)

        if (DIRECTORY_TAGS.includes(tag) && byteCount > 0) {
            if (type !== SHORT_TYPE && type !== LONG_TYPE) throw new ImageLoadError('tiff-failed')

            const readOffset = type === SHORT_TYPE ? readShort : readLong
            const offsetBytes = byteCount / count
            for (let index = 0; index < count; index += 1) checkDirectory(readOffset(valueStart + index * offsetBytes))
        }

        if (tag === PRIVATE_DATA_TAG) checkNestedDirectory(readLong(valueStart))

        if (tag === MAKER_NOTE_TAG) {
            if (NIKON_MARK.every((code, index) => readByte(valueStart + index) === code)) {
                checkTiffDirectories(bytes.subarray(valueStart + NIKON_HEADER_BYTES, valueStart + byteCount))
            } else {
                checkNestedDirectory(target)
            }
        }
    }

    const checkDirectory = (offset: number) => {
        const entryCount = readShort(offset)
        const entriesStart = offset + 2

        spend(DIRECTORY_FRAME_BYTES)
        for (let index = 0; index < entryCount; index += 1) checkEntry(entriesStart + index * ENTRY_BYTES)

        return readLong(entriesStart + entryCount * ENTRY_BYTES)
    }

    if (bytes.length < HEADER_BYTES) throw new ImageLoadError('tiff-failed')

    let nextDirectory = readLong(4)
    do {
        nextDirectory = checkDirectory(nextDirectory)
    } while (nextDirectory !== 0)
}
