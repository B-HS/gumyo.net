import { drawPaper, type OpenedPictures } from '@features/memo/drawing/draw-paper'
import { type Drawing, readDrawing, writeDrawing } from '@features/memo/drawing/drawing'
import { createCanvas, getPictureType, toPictureBlob } from '@features/memo/drawing/open-picture'

/** A picture as it was before somebody drew on it, with what they drew. */
export type MarkedPicture = { original: Blob; drawing: Drawing }

const MARK = 'MEMOMARK'
const LENGTHS_SIZE = 8
const HALF = 4
const FOOTER_SIZE = LENGTHS_SIZE + MARK.length
const QUALITY = 0.92

/**
 * Puts the original and the drawing behind the end of a picture. Nothing that opens pictures reads on there, as cameras rely on for the film of a moving photo.
 * So the block of a picture stays one file, and what was drawn can be changed later.
 */
const addMarks = (picture: Blob, { original, drawing }: MarkedPicture) => {
    const marks = new Blob([writeDrawing(drawing)])
    const lengths = new DataView(new ArrayBuffer(LENGTHS_SIZE))
    lengths.setUint32(0, marks.size)
    lengths.setUint32(HALF, original.size)
    return new Blob([picture, marks, original, lengths.buffer, MARK], { type: picture.type })
}

/** Reads what `addMarks` has put behind a picture, or returns `null` for any other picture. */
export const readMarkedPicture = async (picture: Blob): Promise<MarkedPicture | null> => {
    const footer = picture.slice(Math.max(0, picture.size - FOOTER_SIZE))
    if (footer.size < FOOTER_SIZE || (await footer.slice(LENGTHS_SIZE).text()) !== MARK) return null
    const lengths = new DataView(await footer.arrayBuffer())
    const originalStart = picture.size - FOOTER_SIZE - lengths.getUint32(HALF)
    const marksStart = originalStart - lengths.getUint32(0)
    if (marksStart < 0) return null
    const drawing = readDrawing(await picture.slice(marksStart, originalStart).text())
    if (drawing === null) return null
    return { original: picture.slice(originalStart, picture.size - FOOTER_SIZE, picture.type), drawing }
}

/** Draws onto a picture in its own size. Without anything drawn it is the original again. */
export const createMarkedPicture = async (original: Blob, photo: HTMLImageElement, drawing: Drawing, pictures: OpenedPictures) => {
    if (drawing.items.length === 0) return original
    const canvas = createCanvas(photo.naturalWidth, photo.naturalHeight)
    drawPaper(canvas, drawing.items, pictures, photo)
    return addMarks(await toPictureBlob(canvas, getPictureType(original.type), QUALITY), { original, drawing })
}
