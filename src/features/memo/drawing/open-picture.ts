import type { DrawingItem } from '@features/memo/drawing/drawing'
import type { OpenedPictures } from '@features/memo/drawing/draw-paper'

/** Phones refuse canvases that are larger. */
const MAX_AREA = 16_000_000
/** A picture that is put into a drawing is part of its file, so it is made smaller. */
const PLACED_WIDTH = 1600
const PLACED_QUALITY = 0.85
const JPEG = 'image/jpeg'
const PNG = 'image/png'

/** Opens a picture the way that it is meant to stand, as cameras note it. */
export const openPicture = async (address: string) => {
    const picture = new Image()
    picture.src = address
    await picture.decode()
    return picture
}

/** Opens a file that is a picture. */
export const openPictureFile = async (blob: Blob) => {
    const address = URL.createObjectURL(blob)
    try {
        return await openPicture(address)
    } finally {
        URL.revokeObjectURL(address)
    }
}

/** A canvas of a size, or smaller in the same shape where a browser would refuse it. */
export const createCanvas = (width: number, height: number) => {
    const scale = Math.min(1, Math.sqrt(MAX_AREA / (width * height)))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(width * scale))
    canvas.height = Math.max(1, Math.round(height * scale))
    return canvas
}

/** Photos stay photos. Anything else may have parts that shine through. */
export const getPictureType = (type: string) => (type === JPEG || type === 'image/heic' || type === 'image/heif' ? JPEG : PNG)

export const toPictureBlob = (canvas: HTMLCanvasElement, type: string = PNG, quality?: number) =>
    new Promise<Blob>((resolve, reject) => {
        canvas.toBlob((blob) => (blob === null ? reject(new Error('the canvas gave no picture')) : resolve(blob)), type, quality)
    })

/** Makes a picture ready to stand in a drawing. */
export const readPlacedPicture = async (file: Blob) => {
    const picture = await openPictureFile(file)
    const scale = Math.min(1, PLACED_WIDTH / picture.naturalWidth)
    const canvas = createCanvas(picture.naturalWidth * scale, picture.naturalHeight * scale)
    canvas.getContext('2d')?.drawImage(picture, 0, 0, canvas.width, canvas.height)
    return { data: canvas.toDataURL(getPictureType(file.type), PLACED_QUALITY), width: canvas.width, height: canvas.height }
}

/** Opens the pictures that stand in a drawing. One that cannot be opened is left out. */
export const openPlacedPictures = async (items: readonly DrawingItem[]): Promise<OpenedPictures> => {
    const data = [...new Set(items.flatMap((item) => (item.type === 'picture' ? [item.data] : [])))]
    const opened = await Promise.all(
        data.map(async (address) => {
            const picture = await openPicture(address).catch(() => null)
            return picture === null ? [] : [[address, picture] as const]
        }),
    )
    return new Map(opened.flat())
}
