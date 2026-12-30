import type { RgbaImage } from '@shared/lib/document-scan/rgba-image.type'
import type { ScanMode } from '@shared/scan-cropper/constants/scanner'

export type LoadedImage = {
    canvas: HTMLCanvasElement
    width: number
    height: number
    fileName: string
}

export type ScanResult = {
    image: RgbaImage
    mode: ScanMode
    version: number
}
