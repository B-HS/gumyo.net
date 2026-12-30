import { MAX_DECODED_PIXELS } from '@shared/scan-cropper/constants/scanner'
import type { IFD } from 'utif'
import { checkTiffDirectories } from '@shared/scan-cropper/lib/check-tiff-directories'
import { ImageLoadError } from '@shared/scan-cropper/lib/errors'
import type { RgbaImage } from '@shared/lib/document-scan/rgba-image.type'

const CHANNEL_COUNT = 4
const WIDTH_TAG = 't256'
const HEIGHT_TAG = 't257'
const ORIENTATION_TAG = 't274'
const FIRST_TRANSPOSED_ORIENTATION = 5

type UtifApi = {
    decode: typeof import('utif').decode
    decodeImage: typeof import('utif').decodeImage
    toRGBA8: typeof import('utif').toRGBA8
}

const isUtifApi = (value: unknown): value is UtifApi => {
    if (typeof value !== 'object' || value === null) {
        return false
    }

    if (!('decode' in value) || typeof value.decode !== 'function') {
        return false
    }

    if (!('decodeImage' in value) || typeof value.decodeImage !== 'function') {
        return false
    }

    if (!('toRGBA8' in value) || typeof value.toRGBA8 !== 'function') {
        return false
    }

    return true
}

const loadUtif = async (): Promise<UtifApi> => {
    const loaded: unknown = await import('utif')

    if (isUtifApi(loaded)) {
        return loaded
    }

    if (typeof loaded === 'object' && loaded !== null && 'default' in loaded && isUtifApi(loaded.default)) {
        return loaded.default
    }

    throw new ImageLoadError('tiff-failed')
}

const readNumberTag = (ifd: IFD, tag: string) => {
    const values = ifd[tag]
    const value = Array.isArray(values) ? values[0] : undefined

    return typeof value === 'number' ? value : 0
}

const getPixelCount = (ifd: IFD) => readNumberTag(ifd, WIDTH_TAG) * readNumberTag(ifd, HEIGHT_TAG)

const pickLargestIfd = (ifds: IFD[]) => ifds.reduce((largest, current) => (getPixelCount(current) > getPixelCount(largest) ? current : largest))

const getOrientedPoint = (x: number, y: number, width: number, height: number, orientation: number) => {
    const right = width - 1 - x
    const bottom = height - 1 - y

    switch (orientation) {
        case 2:
            return { x: right, y }
        case 3:
            return { x: right, y: bottom }
        case 4:
            return { x, y: bottom }
        case 5:
            return { x: y, y: x }
        case 6:
            return { x: bottom, y: x }
        case 7:
            return { x: bottom, y: right }
        case 8:
            return { x: y, y: right }
        default:
            return { x, y }
    }
}

const applyOrientation = (image: RgbaImage, orientation: number): RgbaImage => {
    if (orientation < 2 || orientation > 8) {
        return image
    }

    const isTransposed = orientation >= FIRST_TRANSPOSED_ORIENTATION
    const width = isTransposed ? image.height : image.width
    const height = isTransposed ? image.width : image.height
    const getTargetIndex = (x: number, y: number) => {
        const point = getOrientedPoint(x, y, image.width, image.height, orientation)
        return point.y * width + point.x
    }
    const origin = getTargetIndex(0, 0)
    const columnStep = getTargetIndex(1, 0) - origin
    const rowStep = getTargetIndex(0, 1) - origin
    const source = new Uint32Array(image.data.buffer)
    const target = new Uint32Array(source.length)

    for (let y = 0; y < image.height; y += 1) {
        for (let x = 0; x < image.width; x += 1) {
            target[origin + y * rowStep + x * columnStep] = source[y * image.width + x]
        }
    }

    return { width, height, data: new Uint8ClampedArray(target.buffer) }
}

export const decodeTiff = async (file: Blob): Promise<RgbaImage> => {
    try {
        const UTIF = await loadUtif()
        const buffer = await file.arrayBuffer()

        checkTiffDirectories(new Uint8Array(buffer))

        const ifds = UTIF.decode(buffer)

        if (ifds.length === 0) {
            throw new ImageLoadError('tiff-failed')
        }

        const ifd = pickLargestIfd(ifds)

        if (getPixelCount(ifd) > MAX_DECODED_PIXELS) {
            throw new ImageLoadError('decode-too-large')
        }

        UTIF.decodeImage(buffer, ifd)
        const rgba = UTIF.toRGBA8(ifd)

        if (ifd.width <= 0 || ifd.height <= 0 || rgba.length !== ifd.width * ifd.height * CHANNEL_COUNT) {
            throw new ImageLoadError('tiff-failed')
        }

        return applyOrientation({ width: ifd.width, height: ifd.height, data: new Uint8ClampedArray(rgba) }, readNumberTag(ifd, ORIENTATION_TAG))
    } catch (error) {
        if (error instanceof ImageLoadError) {
            throw error
        }

        throw new ImageLoadError('tiff-failed')
    }
}
