import { createCanvas } from '@features/memo/drawing/open-picture'

const QUARTER = Math.PI / 2

/** Turns a canvas by quarters to the right. */
export const drawTurnedCanvas = (source: HTMLCanvasElement, quarters: number) => {
    if (quarters === 0) return source
    const isUpright = quarters % 2 === 0
    const canvas = createCanvas(isUpright ? source.width : source.height, isUpright ? source.height : source.width)
    const context = canvas.getContext('2d')
    context?.translate(canvas.width / 2, canvas.height / 2)
    context?.rotate(quarters * QUARTER)
    context?.drawImage(source, -source.width / 2, -source.height / 2)
    return canvas
}
