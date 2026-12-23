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
