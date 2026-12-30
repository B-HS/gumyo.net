import type { ExportFormat } from '@shared/scan-cropper/constants/scanner'
import { JPEG_QUALITY } from '@shared/scan-cropper/constants/scanner'
import { EXPORT_MIME_TYPE } from '@shared/scan-cropper/lib/export-image'
import type { RgbaImage } from '@shared/lib/document-scan/rgba-image.type'

const WHITE = '#ffffff'

export const readCanvasImage = (canvas: HTMLCanvasElement): RgbaImage => {
    const context = canvas.getContext('2d', { willReadFrequently: true })

    if (!context) {
        throw new Error('canvas-read-failed')
    }

    const imageData = context.getImageData(0, 0, canvas.width, canvas.height)

    return { width: imageData.width, height: imageData.height, data: imageData.data }
}

export const imageToCanvas = (image: RgbaImage) => {
    const canvas = document.createElement('canvas')
    canvas.width = image.width
    canvas.height = image.height

    const context = canvas.getContext('2d')

    if (!context) {
        throw new Error('canvas-create-failed')
    }

    const imageData = new ImageData(image.data, image.width, image.height)
    context.putImageData(imageData, 0, 0)

    return canvas
}

const withWhiteBackground = (canvas: HTMLCanvasElement) => {
    const target = document.createElement('canvas')
    target.width = canvas.width
    target.height = canvas.height

    const context = target.getContext('2d')

    if (!context) {
        throw new Error('canvas-context-failed')
    }

    context.fillStyle = WHITE
    context.fillRect(0, 0, target.width, target.height)
    context.drawImage(canvas, 0, 0)

    return target
}

export const canvasToBlob = async (canvas: HTMLCanvasElement, format: ExportFormat, quality = JPEG_QUALITY) => {
    const source = format === 'jpeg' ? withWhiteBackground(canvas) : canvas

    return new Promise<Blob>((resolve, reject) => {
        source.toBlob(
            (blob) => {
                if (blob) {
                    resolve(blob)
                    return
                }

                reject(new Error('blob-create-failed'))
            },
            EXPORT_MIME_TYPE[format],
            quality,
        )
    })
}
