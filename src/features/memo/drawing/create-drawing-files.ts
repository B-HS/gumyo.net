import { drawPaper, type OpenedPictures } from '@features/memo/drawing/draw-paper'
import { type Drawing, PAPER_WIDTH, writeDrawing } from '@features/memo/drawing/drawing'
import { getItemsBox } from '@features/memo/drawing/drawing-items'
import { createCanvas, toPictureBlob } from '@features/memo/drawing/open-picture'

const MARGIN = 40
const MIN_HEIGHT = 200
const PICTURE_SCALE = 2
const SOURCE_TYPE = 'application/json'

/** Cuts off the empty paper below the last thing. */
const getUsedHeight = ({ items, height }: Drawing) => Math.round(Math.min(height, Math.max(MIN_HEIGHT, (getItemsBox(items)?.bottom ?? 0) + MARGIN)))

const hasPictures = ({ items }: Drawing) => items.some(({ type }) => type === 'picture')

/**
 * Makes the two files of a drawing: the picture that every screen can show, and what it was made of, with which it goes on.
 * The size is that of the paper, or twice as large when there are pictures in it: the dark theme leaves the colors of such a drawing alone.
 */
export const createDrawingFiles = async (drawing: Drawing, pictures: OpenedPictures, name: string) => {
    const height = getUsedHeight(drawing)
    const canvas = createCanvas(PAPER_WIDTH * PICTURE_SCALE, height * PICTURE_SCALE)
    drawPaper(canvas, drawing.items, pictures)
    const picture = await toPictureBlob(canvas)
    const scale = hasPictures(drawing) ? PICTURE_SCALE : 1
    return {
        picture: new File([picture], `${name}.png`, { type: picture.type }),
        source: new File([writeDrawing({ ...drawing, width: PAPER_WIDTH, height })], `${name}.json`, { type: SOURCE_TYPE }),
        width: PAPER_WIDTH * scale,
        height: height * scale,
    }
}
