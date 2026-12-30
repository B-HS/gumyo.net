import { createCanvas, getPictureType, toPictureBlob } from '@features/memo/drawing/open-picture'
import type { Crop } from '@features/memo/picture-edit/crop'

const QUALITY = 0.92
const QUARTER = Math.PI / 2

/** Draws a picture that was turned by quarters to the right, as large as the canvas. */
export const drawTurned = (canvas: HTMLCanvasElement, photo: HTMLImageElement, quarters: number) => {
    const context = canvas.getContext('2d')
    if (context === null) return
    const isUpright = quarters % 2 === 0
    const width = isUpright ? canvas.width : canvas.height
    const height = isUpright ? canvas.height : canvas.width
    context.setTransform(1, 0, 0, 1, 0, 0)
    context.clearRect(0, 0, canvas.width, canvas.height)
    context.translate(canvas.width / 2, canvas.height / 2)
    context.rotate(quarters * QUARTER)
    context.drawImage(photo, -width / 2, -height / 2, width, height)
    context.setTransform(1, 0, 0, 1, 0, 0)
}

export const getTurnedSize = ({ naturalWidth, naturalHeight }: HTMLImageElement, quarters: number) =>
    quarters % 2 === 0 ? { width: naturalWidth, height: naturalHeight } : { width: naturalHeight, height: naturalWidth }

/** Makes a picture of the part that was chosen. */
export const createCroppedPicture = async (photo: HTMLImageElement, quarters: number, crop: Crop, type: string) => {
    const size = getTurnedSize(photo, quarters)
    const whole = createCanvas(size.width, size.height)
    drawTurned(whole, photo, quarters)
    const x = Math.round(crop.left * whole.width)
    const y = Math.round(crop.top * whole.height)
    const part = createCanvas(Math.round(crop.right * whole.width) - x, Math.round(crop.bottom * whole.height) - y)
    part.getContext('2d')?.drawImage(whole, -x, -y)
    return toPictureBlob(part, getPictureType(type), QUALITY)
}
