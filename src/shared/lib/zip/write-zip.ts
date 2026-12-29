import { crc32 } from '@shared/lib/zip/crc32'
import { DEFLATE_FORMAT, ZIP_LENGTH, ZIP_METHOD, ZIP_SIGNATURE, ZIP_UTF_8_FLAG } from '@shared/lib/zip/zip-format'

const VERSION = 20
const MAX_BYTES = 0xffffffff
const MAX_ENTRIES = 0xffff
const FIRST_DOS_YEAR = 1980
const LAST_DOS_YEAR = 2107
const ZIP_TYPE = 'application/zip'
/** These are small already. */
const PACKED_TYPES = /^(?:image\/(?!svg|bmp)|video\/|audio\/|application\/(?:zip|pdf|gzip|x-7z|vnd\.openxmlformats))/

export class ZipTooLargeError extends Error {
    override readonly name = 'ZipTooLargeError'
}

const toDosTime = (date: Date) => {
    const year = Math.min(LAST_DOS_YEAR, Math.max(FIRST_DOS_YEAR, date.getFullYear()))
    return {
        date: ((year - FIRST_DOS_YEAR) << 9) | ((date.getMonth() + 1) << 5) | date.getDate(),
        time: (date.getHours() << 11) | (date.getMinutes() << 5) | (date.getSeconds() >> 1),
    }
}

const sum = async (blob: Blob) => {
    const reader = blob.stream().getReader()
    const read = async (value: number): Promise<number> => {
        const { done, value: bytes } = await reader.read()
        return done ? value : read(crc32(bytes, value))
    }
    return read(0)
}

const pack = async (blob: Blob) => {
    if (blob.size === 0 || PACKED_TYPES.test(blob.type)) return { method: ZIP_METHOD.STORED, packed: blob }
    const packed = await new Response(blob.stream().pipeThrough(new CompressionStream(DEFLATE_FORMAT))).blob()
    return packed.size < blob.size ? { method: ZIP_METHOD.DEFLATED, packed } : { method: ZIP_METHOD.STORED, packed: blob }
}

/** Makes a ZIP archive. The contents stay in blobs, which browsers do not have to hold in the memory. */
export const createZipWriter = () => {
    const parts: BlobPart[] = []
    const directory: Uint8Array<ArrayBuffer>[] = []
    const place = { size: 0 }

    /** What the entry and the directory both say about a file. */
    const writeFacts = (
        view: DataView,
        at: number,
        facts: { method: number; date: number; time: number; sum: number; packed: number; size: number; name: number },
    ) => {
        view.setUint16(at, VERSION, true)
        view.setUint16(at + 2, ZIP_UTF_8_FLAG, true)
        view.setUint16(at + 4, facts.method, true)
        view.setUint16(at + 6, facts.time, true)
        view.setUint16(at + 8, facts.date, true)
        view.setUint32(at + 10, facts.sum, true)
        view.setUint32(at + 14, facts.packed, true)
        view.setUint32(at + 18, facts.size, true)
        view.setUint16(at + 22, facts.name, true)
    }

    return {
        /** Several files may be packed at the same time. */
        add: async (path: string, content: Blob | string, modifiedAt: Date) => {
            const blob = typeof content === 'string' ? new Blob([content], { type: 'text/plain' }) : content
            const name = new TextEncoder().encode(path)
            const [{ method, packed }, checksum] = await Promise.all([pack(blob), sum(blob)])
            const offset = place.size
            const size = ZIP_LENGTH.ENTRY + name.length + packed.size
            if (blob.size > MAX_BYTES || offset + size > MAX_BYTES || directory.length === MAX_ENTRIES) throw new ZipTooLargeError()

            const facts = { method, ...toDosTime(modifiedAt), sum: checksum, packed: packed.size, size: blob.size, name: name.length }
            const head = new Uint8Array(ZIP_LENGTH.ENTRY + name.length)
            const headView = new DataView(head.buffer)
            headView.setUint32(0, ZIP_SIGNATURE.ENTRY, true)
            writeFacts(headView, 4, facts)
            head.set(name, ZIP_LENGTH.ENTRY)
            parts.push(head, packed)
            place.size += size

            const line = new Uint8Array(ZIP_LENGTH.DIRECTORY + name.length)
            const lineView = new DataView(line.buffer)
            lineView.setUint32(0, ZIP_SIGNATURE.DIRECTORY, true)
            lineView.setUint16(4, VERSION, true)
            writeFacts(lineView, 6, facts)
            lineView.setUint32(42, offset, true)
            line.set(name, ZIP_LENGTH.DIRECTORY)
            directory.push(line)
        },
        finish: () => {
            const end = new DataView(new ArrayBuffer(ZIP_LENGTH.END))
            end.setUint32(0, ZIP_SIGNATURE.END, true)
            end.setUint16(8, directory.length, true)
            end.setUint16(10, directory.length, true)
            end.setUint32(
                12,
                directory.reduce((size, { length }) => size + length, 0),
                true,
            )
            end.setUint32(16, place.size, true)
            return new Blob([...parts, ...directory, end], { type: ZIP_TYPE })
        },
    }
}

export type ZipWriter = ReturnType<typeof createZipWriter>
