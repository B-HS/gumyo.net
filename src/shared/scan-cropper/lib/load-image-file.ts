import { MAX_IMAGE_EDGE, MAX_UPLOAD_BYTES } from '@shared/scan-cropper/constants/scanner'
import { convertHeicToJpeg } from '@shared/scan-cropper/lib/decode-heic'
import { decodeTiff } from '@shared/scan-cropper/lib/decode-tiff'
import { ImageLoadError } from '@shared/scan-cropper/lib/errors'
import { detectImageFormat, isSupportedImageFormat } from '@shared/scan-cropper/lib/image-format'
import type { RgbaImage } from '@shared/lib/document-scan/rgba-image.type'
import type { LoadedImage } from '@shared/scan-cropper/lib/image.type'

const createLoadedImage = (
    sourceWidth: number,
    sourceHeight: number,
    fileName: string,
    draw: (context: CanvasRenderingContext2D, width: number, height: number) => void,
): LoadedImage => {
    if (sourceWidth <= 0 || sourceHeight <= 0) {
        throw new ImageLoadError('empty-image')
    }

    const longestEdge = Math.max(sourceWidth, sourceHeight)
    const scale = Math.min(1, MAX_IMAGE_EDGE / longestEdge)
    const width = Math.max(1, Math.round(sourceWidth * scale))
    const height = Math.max(1, Math.round(sourceHeight * scale))
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height

    const context = canvas.getContext('2d', { willReadFrequently: true })

    if (!context) {
        throw new ImageLoadError('canvas-unavailable')
    }

    context.imageSmoothingEnabled = true
    context.imageSmoothingQuality = 'high'
    draw(context, width, height)

    return { canvas, width, height, fileName }
}

const decodeWithImageElement = async (blob: Blob) => {
    const objectUrl = URL.createObjectURL(blob)

    try {
        const image = new Image()
        image.src = objectUrl
        await image.decode()
        return image
    } finally {
        URL.revokeObjectURL(objectUrl)
    }
}

const decodeWithImageElementOrNull = async (blob: Blob) => {
    try {
        return await decodeWithImageElement(blob)
    } catch {
        return null
    }
}

const createLoadedImageFromElement = (image: HTMLImageElement, fileName: string) =>
    createLoadedImage(image.naturalWidth, image.naturalHeight, fileName, (context, width, height) => {
        context.drawImage(image, 0, 0, width, height)
    })

const createLoadedImageFromSvg = (image: HTMLImageElement, fileName: string) => {
    const loaded = createLoadedImageFromElement(image, fileName)

    try {
        loaded.canvas.getContext('2d')?.getImageData(0, 0, 1, 1)
    } catch {
        throw new ImageLoadError('svg-failed')
    }

    return loaded
}

const createLoadedImageFromRgba = (image: RgbaImage, fileName: string) =>
    createLoadedImage(image.width, image.height, fileName, (context, width, height) => {
        if (width === image.width && height === image.height) {
            context.putImageData(new ImageData(image.data, image.width, image.height), 0, 0)
            return
        }

        const fullCanvas = document.createElement('canvas')
        fullCanvas.width = image.width
        fullCanvas.height = image.height

        const fullContext = fullCanvas.getContext('2d')

        if (!fullContext) {
            throw new ImageLoadError('canvas-unavailable')
        }

        fullContext.putImageData(new ImageData(image.data, image.width, image.height), 0, 0)
        context.drawImage(fullCanvas, 0, 0, width, height)
    })

export const loadImageFile = async (file: File): Promise<LoadedImage> => {
    const format = detectImageFormat(file)

    if (!isSupportedImageFormat(format)) {
        throw new ImageLoadError('unsupported-format')
    }

    if (file.size > MAX_UPLOAD_BYTES) {
        throw new ImageLoadError('too-large')
    }

    if (format === 'svgz') {
        const { decompressSvgz } = await import('@shared/scan-cropper/lib/decode-svgz')
        const svg = await decompressSvgz(file)
        const image = await decodeWithImageElementOrNull(svg)

        if (!image) {
            throw new ImageLoadError('svgz-failed')
        }

        return createLoadedImageFromSvg(image, file.name)
    }

    if (format === 'tga') {
        const { decodeTga } = await import('@shared/scan-cropper/lib/decode-tga')
        return createLoadedImageFromRgba(await decodeTga(file), file.name)
    }

    if (format === 'pnm') {
        const { decodePnm } = await import('@shared/scan-cropper/lib/decode-pnm')
        return createLoadedImageFromRgba(await decodePnm(file), file.name)
    }

    if (format === 'qoi') {
        const { decodeQoi } = await import('@shared/scan-cropper/lib/decode-qoi')
        return createLoadedImageFromRgba(await decodeQoi(file), file.name)
    }

    if (format === 'hdr') {
        const { decodeHdr } = await import('@shared/scan-cropper/lib/decode-hdr')
        return createLoadedImageFromRgba(await decodeHdr(file), file.name)
    }

    const nativeImage = await decodeWithImageElementOrNull(file)

    if (nativeImage) {
        return format === 'svg' ? createLoadedImageFromSvg(nativeImage, file.name) : createLoadedImageFromElement(nativeImage, file.name)
    }

    if (format === 'heic') {
        const converted = await convertHeicToJpeg(file)
        const convertedImage = await decodeWithImageElementOrNull(converted)

        if (!convertedImage) {
            throw new ImageLoadError('heic-failed')
        }

        return createLoadedImageFromElement(convertedImage, file.name)
    }

    if (format === 'tiff') {
        const decoded = await decodeTiff(file)
        return createLoadedImageFromRgba(decoded, file.name)
    }

    if (format === 'svg') {
        throw new ImageLoadError('svg-failed')
    }

    if (format === 'jxl') {
        throw new ImageLoadError('jxl-failed')
    }

    if (format === 'jp2') {
        throw new ImageLoadError('jp2-failed')
    }

    throw new ImageLoadError('unreadable')
}
