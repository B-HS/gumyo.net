import { MAX_DECODED_PIXELS } from '@shared/scan-cropper/constants/scanner'
import { ImageLoadError } from '@shared/scan-cropper/lib/errors'
import type { RgbaImage } from '@shared/lib/document-scan/rgba-image.type'

const MAX_HEADER_BYTES = 64 * 1024
const GAMMA = 1 / 2.2

const writePixel = (data: Uint8ClampedArray<ArrayBuffer>, index: number, r: number, g: number, b: number) => {
    const target = index * 4
    data[target] = r
    data[target + 1] = g
    data[target + 2] = b
    data[target + 3] = 255
}

const toneMap = (value: number) => {
    const mapped = value / (1 + value)
    return Math.round(255 * Math.pow(mapped, GAMMA))
}

const toRgba = (r: number, g: number, b: number, exponent: number) => {
    if (exponent === 0) {
        return { r: 0, g: 0, b: 0 }
    }

    const factor = Math.pow(2, exponent - 128) / 256
    return { r: toneMap(r * factor), g: toneMap(g * factor), b: toneMap(b * factor) }
}

const parseResolution = (line: string) => {
    const match = line.trim().match(/^([+-])Y\s+(\d+)\s+([+-])X\s+(\d+)$/)

    if (!match) {
        return null
    }

    const height = Number(match[2])
    const width = Number(match[4])

    if (!Number.isInteger(width) || !Number.isInteger(height) || width <= 0 || height <= 0) {
        return null
    }

    return {
        width,
        height,
        topToBottom: match[1] === '-',
        leftToRight: match[3] === '+',
    }
}

export const decodeHdr = async (file: Blob): Promise<RgbaImage> => {
    const bytes = new Uint8Array(await file.arrayBuffer())

    if (bytes[0] !== 0x23 || bytes[1] !== 0x3f) {
        throw new ImageLoadError('hdr-failed')
    }

    const decoder = new TextDecoder('ascii')
    let offset = 0
    let resolution: ReturnType<typeof parseResolution> = null

    while (offset < bytes.length && offset < MAX_HEADER_BYTES) {
        const lineEnd = bytes.indexOf(10, offset)

        if (lineEnd < 0) {
            throw new ImageLoadError('hdr-failed')
        }

        const line = decoder.decode(bytes.subarray(offset, lineEnd)).replace(/\r$/, '')
        offset = lineEnd + 1

        if (line === '') {
            break
        }

        if (
            line.startsWith('FORMAT=') ||
            line.startsWith('EXPOSURE=') ||
            line.startsWith('GAMMA=') ||
            line.startsWith('PRIMARIES=') ||
            line.startsWith('COLORCORR=') ||
            line.startsWith('#') ||
            line.startsWith('SOFTWARE=') ||
            line.startsWith('VIEW=') ||
            line.startsWith('PIXASPECT=')
        ) {
            continue
        }

        const parsed = parseResolution(line)

        if (parsed) {
            resolution = parsed
        }
    }

    if (!resolution) {
        const lineEnd = bytes.indexOf(10, offset)

        if (lineEnd < 0) {
            throw new ImageLoadError('hdr-failed')
        }

        const line = decoder.decode(bytes.subarray(offset, lineEnd)).replace(/\r$/, '')
        offset = lineEnd + 1
        resolution = parseResolution(line)
    }

    if (!resolution) {
        throw new ImageLoadError('hdr-failed')
    }

    const { width, height, topToBottom, leftToRight } = resolution

    if (width * height > MAX_DECODED_PIXELS) {
        throw new ImageLoadError('decode-too-large')
    }

    const pixelCount = width * height
    const data = new Uint8ClampedArray(pixelCount * 4)
    const scanline = new Uint8Array(width * 4)

    const writeScanline = (y: number) => {
        const targetY = topToBottom ? y : height - 1 - y

        for (let x = 0; x < width; x += 1) {
            const source = x * 4
            const targetX = leftToRight ? x : width - 1 - x
            const color = toRgba(scanline[source], scanline[source + 1], scanline[source + 2], scanline[source + 3])
            writePixel(data, targetY * width + targetX, color.r, color.g, color.b)
        }
    }

    for (let y = 0; y < height; y += 1) {
        if (width >= 8 && width < 32768 && offset + 4 <= bytes.length) {
            const isRle = bytes[offset] === 2 && bytes[offset + 1] === 2 && ((bytes[offset + 2] << 8) | bytes[offset + 3]) === width

            if (isRle) {
                offset += 4

                for (let channel = 0; channel < 4; channel += 1) {
                    let x = 0

                    while (x < width) {
                        if (offset >= bytes.length) throw new ImageLoadError('hdr-failed')
                        const count = bytes[offset]
                        offset += 1

                        if (count === 0) {
                            throw new ImageLoadError('hdr-failed')
                        }

                        if (count > 128) {
                            const run = count - 128

                            if (run === 0 || offset >= bytes.length) throw new ImageLoadError('hdr-failed')
                            const value = bytes[offset]
                            offset += 1

                            for (let index = 0; index < run && x < width; index += 1) {
                                scanline[x * 4 + channel] = value
                                x += 1
                            }
                        } else {
                            if (offset + count > bytes.length) throw new ImageLoadError('hdr-failed')

                            for (let index = 0; index < count && x < width; index += 1) {
                                scanline[x * 4 + channel] = bytes[offset]
                                offset += 1
                                x += 1
                            }
                        }
                    }
                }

                writeScanline(y)
                continue
            }
        }

        if (offset + scanline.length > bytes.length) {
            throw new ImageLoadError('hdr-failed')
        }

        scanline.set(bytes.subarray(offset, offset + scanline.length))
        offset += scanline.length
        writeScanline(y)
    }

    return { width, height, data }
}
