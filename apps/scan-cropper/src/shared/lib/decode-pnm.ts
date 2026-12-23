import { ImageLoadError } from '@shared/lib/errors'
import type { RgbaImage } from '@shared/types/image'

const MAX_DECODED_PIXELS = 40_000_000
const MAX_CHANNEL_VALUE = 65535
const WHITE = 255
const BLACK = 0

type PnmMagic = 'P1' | 'P2' | 'P3' | 'P4' | 'P5' | 'P6' | 'P7'

type PnmReader = {
    bytes: Uint8Array
    state: { offset: number }
    readToken: () => string
    readNumber: () => number
    readLine: () => string
    skipWhitespace: () => void
    skipSingleWhitespace: () => void
}

const isWhitespace = (value: number) => value === 32 || value === 9 || value === 10 || value === 13

const createReader = (bytes: Uint8Array): PnmReader => {
    const state = { offset: 0 }

    const skipWhitespace = () => {
        while (state.offset < bytes.length) {
            const value = bytes[state.offset]

            if (value === 35) {
                while (state.offset < bytes.length && bytes[state.offset] !== 10 && bytes[state.offset] !== 13) {
                    state.offset += 1
                }

                continue
            }

            if (!isWhitespace(value)) {
                return
            }

            state.offset += 1
        }
    }

    const readToken = () => {
        skipWhitespace()
        const start = state.offset

        while (state.offset < bytes.length && !isWhitespace(bytes[state.offset]) && bytes[state.offset] !== 35) {
            state.offset += 1
        }

        if (start === state.offset) {
            throw new ImageLoadError('pnm-failed')
        }

        return new TextDecoder('ascii').decode(bytes.subarray(start, state.offset))
    }

    const readNumber = () => {
        const token = readToken()
        const value = Number(token)

        if (!Number.isInteger(value) || value < 0) {
            throw new ImageLoadError('pnm-failed')
        }

        return value
    }

    const readLine = () => {
        const start = state.offset

        while (state.offset < bytes.length && bytes[state.offset] !== 10) {
            state.offset += 1
        }

        const line = new TextDecoder('ascii').decode(bytes.subarray(start, state.offset))

        if (state.offset < bytes.length) {
            state.offset += 1
        }

        return line.replace(/\r$/, '')
    }

    const skipSingleWhitespace = () => {
        if (bytes[state.offset] === 13 && bytes[state.offset + 1] === 10) {
            state.offset += 2
            return
        }

        if (isWhitespace(bytes[state.offset])) {
            state.offset += 1
        }
    }

    return { bytes, state, readToken, readNumber, readLine, skipWhitespace, skipSingleWhitespace }
}

const readUnsigned = (bytes: Uint8Array, offset: number, bytesPerSample: number) => {
    if (bytesPerSample === 1) {
        return bytes[offset]
    }

    return (bytes[offset] << 8) | bytes[offset + 1]
}

const writePixel = (data: Uint8ClampedArray<ArrayBuffer>, index: number, r: number, g: number, b: number, a = 255) => {
    const target = index * 4
    data[target] = r
    data[target + 1] = g
    data[target + 2] = b
    data[target + 3] = a
}

const parseHeader = (reader: PnmReader) => {
    const magic = reader.readToken() as PnmMagic

    if (!['P1', 'P2', 'P3', 'P4', 'P5', 'P6', 'P7'].includes(magic)) {
        throw new ImageLoadError('pnm-failed')
    }

    if (magic === 'P7') {
        let width = 0
        let height = 0
        let depth = 3
        let maxValue = 255
        reader.skipSingleWhitespace()

        while (true) {
            const line = reader.readLine()
            const trimmed = line.trim()

            if (trimmed === 'ENDHDR') {
                break
            }

            if (trimmed === '' || trimmed.startsWith('#')) {
                continue
            }

            const [key, rawValue] = trimmed.split(/\s+/, 2)

            if (key !== 'WIDTH' && key !== 'HEIGHT' && key !== 'DEPTH' && key !== 'MAXVAL') {
                continue
            }

            const value = Number(rawValue)

            if (!Number.isInteger(value) || value < 0) {
                throw new ImageLoadError('pnm-failed')
            }

            if (key === 'WIDTH') width = value
            if (key === 'HEIGHT') height = value
            if (key === 'DEPTH') depth = value
            if (key === 'MAXVAL') maxValue = value
        }

        return { magic, width, height, depth, maxValue, bytesPerSample: maxValue > 255 ? 2 : 1 }
    }

    const width = reader.readNumber()
    const height = reader.readNumber()
    const maxValue = magic === 'P1' || magic === 'P4' ? 1 : reader.readNumber()

    if (magic === 'P1' || magic === 'P2' || magic === 'P3') {
        reader.skipWhitespace()
    } else {
        reader.skipSingleWhitespace()
    }

    return { magic, width, height, depth: magic === 'P3' || magic === 'P6' ? 3 : 1, maxValue, bytesPerSample: maxValue > 255 ? 2 : 1 }
}

export const decodePnm = async (file: Blob): Promise<RgbaImage> => {
    const bytes = new Uint8Array(await file.arrayBuffer())
    const reader = createReader(bytes)
    const header = parseHeader(reader)
    const { magic, width, height, depth, maxValue, bytesPerSample } = header

    if (width <= 0 || height <= 0 || width * height > MAX_DECODED_PIXELS || maxValue < 1 || maxValue > MAX_CHANNEL_VALUE) {
        throw new ImageLoadError(width * height > MAX_DECODED_PIXELS ? 'decode-too-large' : 'pnm-failed')
    }

    if (depth < 1 || depth > 4) {
        throw new ImageLoadError('pnm-failed')
    }

    const pixelCount = width * height
    const data = new Uint8ClampedArray(pixelCount * 4)
    const scale = (value: number) => Math.round((Math.min(value, maxValue) / maxValue) * 255)

    if (magic === 'P1' || magic === 'P4') {
        if (magic === 'P1') {
            for (let index = 0; index < pixelCount; index += 1) {
                const value = reader.readNumber()
                const gray = value === 1 ? BLACK : WHITE
                writePixel(data, index, gray, gray, gray)
            }
        } else {
            const rowBytes = Math.ceil(width / 8)

            if (reader.state.offset + rowBytes * height > bytes.length) {
                throw new ImageLoadError('pnm-failed')
            }

            for (let y = 0; y < height; y += 1) {
                for (let x = 0; x < width; x += 1) {
                    const byte = bytes[reader.state.offset + y * rowBytes + (x >> 3)]
                    const bit = (byte >> (7 - (x & 7))) & 1
                    const gray = bit === 1 ? BLACK : WHITE
                    writePixel(data, y * width + x, gray, gray, gray)
                }
            }
        }

        return { width, height, data }
    }

    const channelCount = magic === 'P2' || magic === 'P5' ? 1 : magic === 'P3' || magic === 'P6' ? 3 : depth

    if (channelCount < 1 || channelCount > 4) {
        throw new ImageLoadError('pnm-failed')
    }

    if (magic === 'P2' || magic === 'P3') {
        for (let index = 0; index < pixelCount; index += 1) {
            if (channelCount === 1) {
                const gray = scale(reader.readNumber())
                writePixel(data, index, gray, gray, gray)
                continue
            }

            if (channelCount === 2) {
                const gray = scale(reader.readNumber())
                const alpha = scale(reader.readNumber())
                writePixel(data, index, gray, gray, gray, alpha)
                continue
            }

            const r = scale(reader.readNumber())
            const g = scale(reader.readNumber())
            const b = scale(reader.readNumber())
            const a = channelCount === 4 ? scale(reader.readNumber()) : 255
            writePixel(data, index, r, g, b, a)
        }

        return { width, height, data }
    }

    const bytesPerPixel = channelCount * bytesPerSample

    if (reader.state.offset + pixelCount * bytesPerPixel > bytes.length) {
        throw new ImageLoadError('pnm-failed')
    }

    for (let index = 0; index < pixelCount; index += 1) {
        const offset = reader.state.offset + index * bytesPerPixel

        if (channelCount === 1) {
            const gray = scale(readUnsigned(bytes, offset, bytesPerSample))
            writePixel(data, index, gray, gray, gray)
            continue
        }

        if (channelCount === 2) {
            const gray = scale(readUnsigned(bytes, offset, bytesPerSample))
            const alpha = scale(readUnsigned(bytes, offset + bytesPerSample, bytesPerSample))
            writePixel(data, index, gray, gray, gray, alpha)
            continue
        }

        const r = scale(readUnsigned(bytes, offset, bytesPerSample))
        const g = scale(readUnsigned(bytes, offset + bytesPerSample, bytesPerSample))
        const b = scale(readUnsigned(bytes, offset + bytesPerSample * 2, bytesPerSample))
        const a = channelCount === 4 ? scale(readUnsigned(bytes, offset + bytesPerSample * 3, bytesPerSample)) : 255
        writePixel(data, index, r, g, b, a)
    }

    return { width, height, data }
}
