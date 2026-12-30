import { MAX_DECODED_PIXELS } from '@shared/scan-cropper/constants/scanner'
import { ImageLoadError } from '@shared/scan-cropper/lib/errors'
import type { RgbaImage } from '@shared/lib/document-scan/rgba-image.type'

const HEADER_SIZE = 14
const END_MARKER = [0, 0, 0, 0, 0, 0, 0, 1]
const INDEX_SIZE = 64

const readUint32 = (bytes: Uint8Array, offset: number) =>
    ((bytes[offset] << 24) | (bytes[offset + 1] << 16) | (bytes[offset + 2] << 8) | bytes[offset + 3]) >>> 0

const hashPixel = (r: number, g: number, b: number, a: number) => (r * 3 + g * 5 + b * 7 + a * 11) % INDEX_SIZE

const isEndMarker = (bytes: Uint8Array, offset: number) => END_MARKER.every((value, index) => bytes[offset + index] === value)

export const decodeQoi = async (file: Blob): Promise<RgbaImage> => {
    const bytes = new Uint8Array(await file.arrayBuffer())

    if (bytes.length < HEADER_SIZE + END_MARKER.length || bytes[0] !== 0x71 || bytes[1] !== 0x6f || bytes[2] !== 0x69 || bytes[3] !== 0x66) {
        throw new ImageLoadError('qoi-failed')
    }

    const width = readUint32(bytes, 4)
    const height = readUint32(bytes, 8)
    const channelCount = bytes[12]

    if (width <= 0 || height <= 0 || (channelCount !== 3 && channelCount !== 4) || width * height > MAX_DECODED_PIXELS) {
        throw new ImageLoadError(width * height > MAX_DECODED_PIXELS ? 'decode-too-large' : 'qoi-failed')
    }

    const pixelCount = width * height
    const data = new Uint8ClampedArray(pixelCount * 4)
    const index = new Uint8Array(INDEX_SIZE * 4)
    let r = 0
    let g = 0
    let b = 0
    let a = 255
    let offset = HEADER_SIZE
    let pixel = 0

    const writeCurrent = () => {
        const target = pixel * 4
        data[target] = r
        data[target + 1] = g
        data[target + 2] = b
        data[target + 3] = a
        pixel += 1
    }

    const updateIndex = () => {
        const target = hashPixel(r, g, b, a) * 4
        index[target] = r
        index[target + 1] = g
        index[target + 2] = b
        index[target + 3] = a
    }

    while (pixel < pixelCount) {
        if (offset >= bytes.length) {
            throw new ImageLoadError('qoi-failed')
        }

        const op = bytes[offset]
        offset += 1

        if (op === 0xfe) {
            if (offset + 3 > bytes.length) throw new ImageLoadError('qoi-failed')
            r = bytes[offset]
            g = bytes[offset + 1]
            b = bytes[offset + 2]
            offset += 3
        } else if (op === 0xff) {
            if (offset + 4 > bytes.length) throw new ImageLoadError('qoi-failed')
            r = bytes[offset]
            g = bytes[offset + 1]
            b = bytes[offset + 2]
            a = bytes[offset + 3]
            offset += 4
        } else {
            const tag = op & 0xc0

            if (tag === 0x00) {
                const target = (op & 0x3f) * 4
                r = index[target]
                g = index[target + 1]
                b = index[target + 2]
                a = index[target + 3]
            } else if (tag === 0x40) {
                r = (r + ((op >> 4) & 0x03) - 2) & 0xff
                g = (g + ((op >> 2) & 0x03) - 2) & 0xff
                b = (b + (op & 0x03) - 2) & 0xff
            } else if (tag === 0x80) {
                if (offset >= bytes.length) throw new ImageLoadError('qoi-failed')
                const second = bytes[offset]
                offset += 1
                const dg = (op & 0x3f) - 32
                r = (r + dg + ((second >> 4) & 0x0f) - 8) & 0xff
                g = (g + dg) & 0xff
                b = (b + dg + (second & 0x0f) - 8) & 0xff
            } else {
                const run = (op & 0x3f) + 1

                for (let index = 0; index < run && pixel < pixelCount; index += 1) {
                    writeCurrent()
                }

                updateIndex()
                continue
            }
        }

        writeCurrent()
        updateIndex()
    }

    if (offset + END_MARKER.length <= bytes.length && !isEndMarker(bytes, offset)) {
        throw new ImageLoadError('qoi-failed')
    }

    return { width, height, data }
}
