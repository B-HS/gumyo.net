import { createCanvas, toPictureBlob } from '@features/memo/drawing/open-picture'
import { drawTurnedCanvas } from '@features/memo/scan/draw-turned-canvas'
import { toBlackAndWhite, toGrayscale } from '@shared/lib/document-scan/enhance'
import { findPaper } from '@shared/lib/document-scan/find-paper'
import { measureQuad, orderPoints, type Quad } from '@shared/lib/document-scan/geometry'
import type { RgbaImage } from '@shared/lib/document-scan/rgba-image.type'
import { warpPerspective } from '@shared/lib/document-scan/warp'

export const SCAN_FILTERS = ['color', 'grayscale', 'bw', 'photo'] as const

export type ScanFilter = (typeof SCAN_FILTERS)[number]

/** A picture of a page. The corners are shares of its width and height, from the top left one on. */
export type ScanPage = { id: string; photo: HTMLCanvasElement; corners: Quad; filter: ScanFilter; quarters: number }

const CHANNEL_COUNT = 4
const OPAQUE = 255
const LEVELS = 256
const MAX_SIDE = 2400
/** Small enough to look several times each second. */
const VIEW_SIDE = 240
const PHOTO_SIDE = 960
/** Paper is most of a page, so what the brighter half of it has is white. */
const PAPER_SHARE = 0.5
const MIN_PAPER = 80
const INSET = 0.06
const QUALITY = 0.85
const JPEG = 'image/jpeg'

export const WHOLE_PHOTO: Quad = [
    { x: INSET, y: INSET },
    { x: 1 - INSET, y: INSET },
    { x: 1 - INSET, y: 1 - INSET },
    { x: INSET, y: 1 - INSET },
]

const shrink = (source: CanvasImageSource, width: number, height: number, side: number) => {
    const scale = Math.min(1, side / Math.max(width, height))
    const canvas = createCanvas(width * scale, height * scale)
    canvas.getContext('2d', { willReadFrequently: true })?.drawImage(source, 0, 0, canvas.width, canvas.height)
    return canvas
}

const readImage = (canvas: HTMLCanvasElement): RgbaImage => {
    const context = canvas.getContext('2d', { willReadFrequently: true })
    if (context === null) throw new Error('the canvas cannot be read')
    const { width, height, data } = context.getImageData(0, 0, canvas.width, canvas.height)
    return { width, height, data }
}

/** Makes the paper white and takes the tint of the light away, color by color. */
export const whiten = ({ width, height, data }: RgbaImage): RgbaImage => {
    const levels = Array.from({ length: CHANNEL_COUNT - 1 }, (_, channel) => {
        const counts = new Uint32Array(LEVELS)
        for (let offset = channel; offset < data.length; offset += CHANNEL_COUNT) counts[data[offset] ?? 0] = (counts[data[offset] ?? 0] ?? 0) + 1
        const wanted = width * height * PAPER_SHARE
        const seen = { count: 0 }
        return Math.max(
            MIN_PAPER,
            counts.findLastIndex((count) => {
                seen.count += count
                return seen.count >= wanted
            }),
        )
    })
    return {
        width,
        height,
        data: data.map((value, index) => ((index + 1) % CHANNEL_COUNT === 0 ? value : (value * OPAQUE) / (levels[index % CHANNEL_COUNT] ?? OPAQUE))),
    }
}

const FILTERS: Record<ScanFilter, (image: RgbaImage) => RgbaImage> = {
    color: whiten,
    grayscale: (image) => toGrayscale(whiten(image)),
    bw: toBlackAndWhite,
    photo: (image) => image,
}

/** Finds the paper in a view, in shares of its size. */
export const findCorners = (source: CanvasImageSource, width: number, height: number, side = VIEW_SIDE): Quad | null => {
    const small = shrink(source, width, height, side)
    const found = findPaper(readImage(small))
    if (found === null) return null
    const toShare = ({ x, y }: Quad[number]) => ({ x: x / Math.max(1, small.width - 1), y: y / Math.max(1, small.height - 1) })
    const [topLeft, topRight, bottomRight, bottomLeft] = found
    return [toShare(topLeft), toShare(topRight), toShare(bottomRight), toShare(bottomLeft)]
}

export const createScanPage = (source: CanvasImageSource, width: number, height: number, filter: ScanFilter): ScanPage => ({
    id: crypto.randomUUID(),
    photo: shrink(source, width, height, MAX_SIDE),
    corners: findCorners(source, width, height, PHOTO_SIDE) ?? WHOLE_PHOTO,
    filter,
    quarters: 0,
})

/** Cuts the page out of its photo and lays it flat. `side` limits the photo that it is made from. */
export const renderScanPage = ({ photo, corners, filter, quarters }: ScanPage, side = MAX_SIDE) => {
    const source = shrink(photo, photo.width, photo.height, side)
    const quad = orderPoints(corners.map(({ x, y }) => ({ x: x * (source.width - 1), y: y * (source.height - 1) })))
    const { width, height, data } = FILTERS[filter](warpPerspective(readImage(source), quad, measureQuad(quad)))
    const flat = createCanvas(width, height)
    flat.getContext('2d')?.putImageData(new ImageData(data, width, height), 0, 0)
    return drawTurnedCanvas(flat, quarters)
}

export const createScanPicture = async (page: ScanPage) => {
    const canvas = renderScanPage(page)
    return { picture: new Uint8Array(await (await toPictureBlob(canvas, JPEG, QUALITY)).arrayBuffer()), width: canvas.width, height: canvas.height }
}
