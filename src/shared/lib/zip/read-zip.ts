import { DEFLATE_FORMAT, ZIP_LENGTH, ZIP_METHOD, ZIP_SIGNATURE, ZIP_UTF_8_FLAG } from '@shared/lib/zip/zip-format'

export type ZipEntry = {
    path: string
    size: number
    /** In the time of this device, because the archive does not say in which it is. */
    modifiedAt: Date
    read: () => Promise<Blob>
}

export type ZipErrorCode = 'UNREADABLE' | 'ENCRYPTED'

export class ZipError extends Error {
    override readonly name = 'ZipError'

    constructor(readonly code: ZipErrorCode) {
        super(code)
    }
}

const COMMENT_MAX_LENGTH = 0xffff
const FULL_32 = 0xffffffff
const FULL_16 = 0xffff
const EXTRA_64 = 0x0001
const ENCRYPTED_FLAG = 0x0001
const FIRST_DOS_YEAR = 1980
const SECONDS_PER_DOS_UNIT = 2
/** What the names are in when the archive does not say, as those that are made on a Korean computer. */
const OTHER_ENCODING = 'euc-kr'

const readView = async (blob: Blob, start: number, end: number) => new DataView(await blob.slice(start, end).arrayBuffer())

const readBig = (view: DataView, offset: number) => Number(view.getBigUint64(offset, true))

const findEnd = (view: DataView) => {
    for (let offset = view.byteLength - ZIP_LENGTH.END; offset >= 0; offset -= 1)
        if (view.getUint32(offset, true) === ZIP_SIGNATURE.END) return offset
    throw new ZipError('UNREADABLE')
}

/** Archives with more than 4 GB or 65535 files keep the numbers in another place, in front of the end. */
const readDirectoryPlace = async (blob: Blob) => {
    const tailStart = Math.max(0, blob.size - ZIP_LENGTH.END - COMMENT_MAX_LENGTH)
    const tail = await readView(blob, tailStart, blob.size)
    const end = findEnd(tail)
    const place = { count: tail.getUint16(end + 10, true), size: tail.getUint32(end + 12, true), offset: tail.getUint32(end + 16, true) }
    if (place.count !== FULL_16 && place.size !== FULL_32 && place.offset !== FULL_32) return place

    const locator = end - ZIP_LENGTH.LOCATOR_64
    if (locator < 0 || tail.getUint32(locator, true) !== ZIP_SIGNATURE.LOCATOR_64) return place
    const start = readBig(tail, locator + 8)
    const large = await readView(blob, start, start + ZIP_LENGTH.END_64)
    if (large.byteLength < ZIP_LENGTH.END_64 || large.getUint32(0, true) !== ZIP_SIGNATURE.END_64) throw new ZipError('UNREADABLE')
    return { count: readBig(large, 32), size: readBig(large, 40), offset: readBig(large, 48) }
}

const readName = (bytes: Uint8Array, isUtf8: boolean) => {
    if (isUtf8) return new TextDecoder().decode(bytes)
    try {
        return new TextDecoder('utf-8', { fatal: true }).decode(bytes)
    } catch {
        return new TextDecoder(OTHER_ENCODING).decode(bytes)
    }
}

const readTime = (date: number, time: number) =>
    new Date(
        FIRST_DOS_YEAR + (date >> 9),
        Math.max(0, ((date >> 5) & 0xf) - 1),
        Math.max(1, date & 0x1f),
        time >> 11,
        (time >> 5) & 0x3f,
        (time & 0x1f) * SECONDS_PER_DOS_UNIT,
    )

/** The numbers that do not fit into 32 bits stand in the extra field, only those and always in this order. */
const readLargeNumbers = (extra: DataView, numbers: { size: number; packedSize: number; offset: number }) => {
    const find = (at: number): number | null => {
        if (at + 4 > extra.byteLength) return null
        return extra.getUint16(at, true) === EXTRA_64 ? at + 4 : find(at + 4 + extra.getUint16(at + 2, true))
    }
    const start = find(0)
    if (start === null) return numbers
    const place = { at: start }
    const read = (value: number) => {
        if (value !== FULL_32 || place.at + 8 > extra.byteLength) return value
        place.at += 8
        return readBig(extra, place.at - 8)
    }
    const size = read(numbers.size)
    const packedSize = read(numbers.packedSize)
    return { size, packedSize, offset: read(numbers.offset) }
}

const readContent = async (blob: Blob, method: number, packedSize: number, offset: number) => {
    const head = await readView(blob, offset, offset + ZIP_LENGTH.ENTRY)
    if (head.byteLength < ZIP_LENGTH.ENTRY || head.getUint32(0, true) !== ZIP_SIGNATURE.ENTRY) throw new ZipError('UNREADABLE')
    const start = offset + ZIP_LENGTH.ENTRY + head.getUint16(26, true) + head.getUint16(28, true)
    const packed = blob.slice(start, start + packedSize)
    if (method === ZIP_METHOD.STORED) return packed
    if (method !== ZIP_METHOD.DEFLATED) throw new ZipError('UNREADABLE')
    return new Response(packed.stream().pipeThrough(new DecompressionStream(DEFLATE_FORMAT))).blob()
}

/** Lists the files of a ZIP archive without unpacking them. Folders are left out, because the paths have them. */
export const readZip = async (blob: Blob): Promise<readonly ZipEntry[]> => {
    const { count, size, offset } = await readDirectoryPlace(blob)
    const directory = await readView(blob, offset, offset + size)
    const entries: ZipEntry[] = []
    const place = { at: 0 }
    for (let index = 0; index < count; index += 1) {
        const { at } = place
        if (at + ZIP_LENGTH.DIRECTORY > directory.byteLength || directory.getUint32(at, true) !== ZIP_SIGNATURE.DIRECTORY)
            throw new ZipError('UNREADABLE')
        const flags = directory.getUint16(at + 8, true)
        const nameLength = directory.getUint16(at + 28, true)
        const extraLength = directory.getUint16(at + 30, true)
        const nameStart = at + ZIP_LENGTH.DIRECTORY
        place.at = nameStart + nameLength + extraLength + directory.getUint16(at + 32, true)
        const path = readName(new Uint8Array(directory.buffer, nameStart, nameLength), (flags & ZIP_UTF_8_FLAG) !== 0).replaceAll('\\', '/')
        if (path.endsWith('/')) continue
        if ((flags & ENCRYPTED_FLAG) !== 0) throw new ZipError('ENCRYPTED')

        const method = directory.getUint16(at + 10, true)
        const numbers = readLargeNumbers(new DataView(directory.buffer, nameStart + nameLength, extraLength), {
            size: directory.getUint32(at + 24, true),
            packedSize: directory.getUint32(at + 20, true),
            offset: directory.getUint32(at + 42, true),
        })
        entries.push({
            path,
            size: numbers.size,
            modifiedAt: readTime(directory.getUint16(at + 14, true), directory.getUint16(at + 12, true)),
            read: () => readContent(blob, method, numbers.packedSize, numbers.offset),
        })
    }
    return entries
}
