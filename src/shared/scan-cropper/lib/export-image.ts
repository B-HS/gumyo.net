import type { ExportFormat } from '@shared/scan-cropper/constants/scanner'

export const EXPORT_MIME_TYPE: Record<ExportFormat, string> = {
    png: 'image/png',
    jpeg: 'image/jpeg',
}

export type ExportRotation = 0 | 90 | 180 | 270

export type ExportTransform = {
    rotation: ExportRotation
    flipX: boolean
    flipY: boolean
}

export type ImageSize = {
    width: number
    height: number
}

export const getRotatedSize = (width: number, height: number, rotation: ExportRotation): ImageSize =>
    rotation === 90 || rotation === 270 ? { width: height, height: width } : { width, height }

export const fitToWidth = (size: ImageSize, targetWidth: number): ImageSize => {
    const width = Math.max(1, Math.min(size.width, Math.round(targetWidth)))
    const height = Math.max(1, Math.round((width / size.width) * size.height))

    return { width, height }
}

export const getPreviewSize = (size: ImageSize, maxEdge: number): ImageSize => {
    const scale = Math.min(1, maxEdge / Math.max(size.width, size.height))

    return {
        width: Math.max(1, Math.round(size.width * scale)),
        height: Math.max(1, Math.round(size.height * scale)),
    }
}

export const drawTransformedImage = (
    context: CanvasRenderingContext2D,
    source: CanvasImageSource,
    sourceWidth: number,
    sourceHeight: number,
    transform: ExportTransform,
    outputWidth: number,
    outputHeight: number,
) => {
    const rotatedSize = getRotatedSize(sourceWidth, sourceHeight, transform.rotation)
    const scale = outputWidth / rotatedSize.width

    context.clearRect(0, 0, outputWidth, outputHeight)
    context.save()
    context.imageSmoothingEnabled = true
    context.imageSmoothingQuality = 'high'
    context.scale(scale, scale)
    context.translate(rotatedSize.width / 2, rotatedSize.height / 2)
    context.scale(transform.flipX ? -1 : 1, transform.flipY ? -1 : 1)
    context.rotate((transform.rotation * Math.PI) / 180)
    context.drawImage(source, -sourceWidth / 2, -sourceHeight / 2)
    context.restore()
}
