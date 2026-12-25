import type { ScanMode } from '@shared/scan-cropper/constants/scanner'

export type RgbaImage = {
    width: number
    height: number
    data: Uint8ClampedArray<ArrayBuffer>
}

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
