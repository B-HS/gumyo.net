import { MAX_DECODED_PIXELS } from '@shared/scan-cropper/constants/scanner'
import { ImageLoadError } from '@shared/scan-cropper/lib/errors'
import type { RgbaImage } from '@shared/lib/document-scan/rgba-image.type'

const HEADER_SIZE = 18
const getColorMapEntryBytes = (depth: number) => Math.max(1, Math.ceil(depth / 8))

const readUint16 = (bytes: Uint8Array, offset: number) => bytes[offset] | (bytes[offset + 1] << 8)

const writePixel = (data: Uint8ClampedArray<ArrayBuffer>, index: number, r: number, g: number, b: number, a: number) => {
    const target = index * 4
    data[target] = r
    data[target + 1] = g
    data[target + 2] = b
    data[target + 3] = a
}

const decodeColor = (bytes: Uint8Array, offset: number, depth: number, attributeBits: number) => {
    if (depth === 15 || depth === 16) {
        const value = readUint16(bytes, offset)
        const r = (((value >> 10) & 0x1f) * 255) / 31
        const g = (((value >> 5) & 0x1f) * 255) / 31
        const b = ((value & 0x1f) * 255) / 31
        const a = attributeBits > 0 ? (value & 0x8000 ? 255 : 0) : 255
        return { r, g, b, a }
    }

    if (depth === 24) {
        return { r: bytes[offset + 2], g: bytes[offset + 1], b: bytes[offset], a: 255 }
    }

    if (depth === 32) {
        return { r: bytes[offset + 2], g: bytes[offset + 1], b: bytes[offset], a: attributeBits > 0 ? bytes[offset + 3] : 255 }
    }

    throw new ImageLoadError('tga-failed')
}

export const decodeTga = async (file: Blob): Promise<RgbaImage> => {
    const bytes = new Uint8Array(await file.arrayBuffer())

    if (bytes.length < HEADER_SIZE) {
        throw new ImageLoadError('tga-failed')
    }

    const idLength = bytes[0]
    const colorMapType = bytes[1]
    const imageType = bytes[2]
    const colorMapFirst = readUint16(bytes, 3)
    const colorMapLength = readUint16(bytes, 5)
    const colorMapDepth = bytes[7]
    const width = readUint16(bytes, 12)
    const height = readUint16(bytes, 14)
    const pixelDepth = bytes[16]
    const imageDescriptor = bytes[17]
    const attributeBits = imageDescriptor & 0x0f

    if (width <= 0 || height <= 0 || width * height > MAX_DECODED_PIXELS) {
        throw new ImageLoadError(width * height > MAX_DECODED_PIXELS ? 'decode-too-large' : 'tga-failed')
    }

    const isColorMapped = imageType === 1 || imageType === 9
    const isTrueColor = imageType === 2 || imageType === 10
    const isGrayscale = imageType === 3 || imageType === 11
    const isRle = imageType >= 9

    if (!isColorMapped && !isTrueColor && !isGrayscale) {
        throw new ImageLoadError('tga-failed')
    }

    if (colorMapType !== 0 && !isColorMapped) {
        throw new ImageLoadError('tga-failed')
    }

    const colorMapEntryBytes = getColorMapEntryBytes(colorMapDepth)
    const colorMapOffset = HEADER_SIZE + idLength
    const colorMapBytes = colorMapLength * colorMapEntryBytes
    const dataOffset = colorMapOffset + colorMapBytes

    if (colorMapType !== 0 && colorMapOffset + colorMapBytes > bytes.length) {
        throw new ImageLoadError('tga-failed')
    }

    const colorMap = new Uint8ClampedArray(Math.max(colorMapFirst + colorMapLength, colorMapLength) * 4)

    if (isColorMapped && colorMapType !== 0) {
        for (let index = 0; index < colorMapLength; index += 1) {
            const source = colorMapOffset + index * colorMapEntryBytes
            const color = decodeColor(bytes, source, colorMapDepth, attributeBits)
            const target = (colorMapFirst + index) * 4
            colorMap[target] = color.r
            colorMap[target + 1] = color.g
            colorMap[target + 2] = color.b
            colorMap[target + 3] = color.a
        }
    }

    const pixelBytes = Math.max(1, Math.ceil(pixelDepth / 8))
    const pixelCount = width * height
    const data = new Uint8ClampedArray(pixelCount * 4)
    let offset = dataOffset
    let sourceIndex = 0
    const topOrigin = (imageDescriptor & 0x20) !== 0
    const rightOrigin = (imageDescriptor & 0x10) !== 0

    const readPixel = () => {
        if (offset + pixelBytes > bytes.length) {
            throw new ImageLoadError('tga-failed')
        }

        if (isColorMapped) {
            const index = pixelBytes === 1 ? bytes[offset] : readUint16(bytes, offset)
            offset += pixelBytes

            if (index < colorMapFirst || index >= colorMapFirst + colorMapLength) {
                throw new ImageLoadError('tga-failed')
            }

            const target = index * 4
            return { r: colorMap[target], g: colorMap[target + 1], b: colorMap[target + 2], a: colorMap[target + 3] }
        }

        if (isGrayscale) {
            const gray = bytes[offset]
            const alpha = pixelBytes >= 2 ? bytes[offset + 1] : 255
            offset += pixelBytes
            return { r: gray, g: gray, b: gray, a: alpha }
        }

        const color = decodeColor(bytes, offset, pixelDepth, attributeBits)
        offset += pixelBytes
        return color
    }

    const writeSource = (color: { r: number; g: number; b: number; a: number }) => {
        const sourceY = Math.floor(sourceIndex / width)
        const sourceX = sourceIndex % width
        const targetY = topOrigin ? sourceY : height - 1 - sourceY
        const targetX = rightOrigin ? width - 1 - sourceX : sourceX
        writePixel(data, targetY * width + targetX, color.r, color.g, color.b, color.a)
        sourceIndex += 1
    }

    if (isRle) {
        while (sourceIndex < pixelCount) {
            if (offset >= bytes.length) {
                throw new ImageLoadError('tga-failed')
            }

            const packet = bytes[offset]
            offset += 1
            const count = (packet & 0x7f) + 1

            if (packet & 0x80) {
                const color = readPixel()

                for (let index = 0; index < count && sourceIndex < pixelCount; index += 1) {
                    writeSource(color)
                }
            } else {
                for (let index = 0; index < count && sourceIndex < pixelCount; index += 1) {
                    writeSource(readPixel())
                }
            }
        }
    } else {
        for (let index = 0; index < pixelCount; index += 1) {
            writeSource(readPixel())
        }
    }

    return { width, height, data }
}
