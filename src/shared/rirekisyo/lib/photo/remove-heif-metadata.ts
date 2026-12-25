import { createView, readText } from '@shared/rirekisyo/lib/photo/bytes'

type Box = { type: string; start: number; end: number }
type Extent = { start: number; end: number }

const TYPE_SIZE = 4
const BOX_HEADER_SIZE = 8
const LARGE_BOX_HEADER_SIZE = 16
const VERSION_SIZE = 4
const LARGE_SIZE_MARK = 1
const METADATA_ITEM_TYPES = ['Exif', 'mime']
const ITEM_DATA_METHOD = 1
const PICTURE_BOX_TYPES = ['ftyp', 'meta', 'mdat']
const MOVIE_BOX_TYPE = 'moov'

const readBoxes = (bytes: Uint8Array, start: number, end: number) => {
    const view = createView(bytes)
    const boxes: Box[] = []
    let offset = start

    while (offset + BOX_HEADER_SIZE <= end) {
        const size = view.getUint32(offset)
        const isLarge = size === LARGE_SIZE_MARK
        const boxEnd = size === 0 ? end : offset + (isLarge ? Number(view.getBigUint64(offset + BOX_HEADER_SIZE)) : size)
        const contentStart = offset + (isLarge ? LARGE_BOX_HEADER_SIZE : BOX_HEADER_SIZE)
        if (boxEnd < contentStart || boxEnd > end) throw new RangeError('The box ends outside of its parent')

        boxes.push({ type: readText(bytes, offset + TYPE_SIZE, TYPE_SIZE), start: contentStart, end: boxEnd })
        offset = boxEnd
    }
    return boxes
}

const readMetadataItemIds = (bytes: Uint8Array, { start, end }: Box) => {
    const view = createView(bytes)
    const countSize = bytes[start] === 0 ? 2 : 4
    const entries = readBoxes(bytes, start + VERSION_SIZE + countSize, end)

    return new Set(
        entries.flatMap((entry) => {
            const isLongId = bytes[entry.start] >= 3
            const idStart = entry.start + VERSION_SIZE
            const typeStart = idStart + (isLongId ? 4 : 2) + 2
            return METADATA_ITEM_TYPES.includes(readText(bytes, typeStart, TYPE_SIZE))
                ? [isLongId ? view.getUint32(idStart) : view.getUint16(idStart)]
                : []
        }),
    )
}

const readExtents = (bytes: Uint8Array, { start }: Box, itemIds: ReadonlySet<number>, itemDataStart: number) => {
    const view = createView(bytes)
    const extents: Extent[] = []
    const version = bytes[start]
    let offset = start + VERSION_SIZE

    const read = (size: number) => {
        const position = offset
        offset += size
        if (size === 0) return 0
        if (size === 2) return view.getUint16(position)
        return size === 4 ? view.getUint32(position) : Number(view.getBigUint64(position))
    }

    const sizes = read(2)
    const [offsetSize, lengthSize, baseSize, indexSize] = [sizes >> 12, (sizes >> 8) & 15, (sizes >> 4) & 15, version === 0 ? 0 : sizes & 15]
    const itemCount = read(version < 2 ? 2 : 4)

    for (let item = 0; item < itemCount; item += 1) {
        const id = read(version < 2 ? 2 : 4)
        const method = version === 0 ? 0 : read(2) & 15
        read(2)
        const base = read(baseSize) + (method === ITEM_DATA_METHOD ? itemDataStart : 0)
        const extentCount = read(2)
        for (let index = 0; index < extentCount; index += 1) {
            read(indexSize)
            const extentStart = base + read(offsetSize)
            const length = read(lengthSize)
            if (itemIds.has(id)) extents.push({ start: extentStart, end: length === 0 ? bytes.length : extentStart + length })
        }
    }
    return extents
}

/**
 * Blanks out the Exif and XMP data of an AVIF or HEIC picture and the parts that do not draw it, such as the video of a motion photo. The size of the file stays, because the other parts are found by their place in it.
 * These formats keep the orientation outside of Exif. Returns `null` for an image sequence and when the bytes cannot be followed.
 */
export const removeHeifMetadata = (bytes: Uint8Array<ArrayBuffer>) => {
    try {
        const fileBoxes = readBoxes(bytes, 0, bytes.length)
        const meta = fileBoxes.find(({ type }) => type === 'meta')
        if (meta === undefined || fileBoxes.some(({ type }) => type === MOVIE_BOX_TYPE)) return null

        const boxes = readBoxes(bytes, meta.start + VERSION_SIZE, meta.end)
        const [items, locations, itemData] = ['iinf', 'iloc', 'idat'].map((name) => boxes.find(({ type }) => type === name))
        if (items === undefined || locations === undefined) return null

        const cleaned = bytes.slice()
        const extents = readExtents(bytes, locations, readMetadataItemIds(bytes, items), itemData?.start ?? 0)
        if (extents.some(({ start, end }) => start >= end || end > bytes.length)) return null

        const otherBoxes = fileBoxes.filter(({ type }) => !PICTURE_BOX_TYPES.includes(type))
        for (const { start, end } of [...extents, ...otherBoxes]) cleaned.fill(0, start, end)
        return cleaned
    } catch (error) {
        if (error instanceof RangeError) return null
        throw error
    }
}
