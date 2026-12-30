import type { MemoIcon } from '@entities/memo/page/page.schema'
import { createCanvas, openPictureFile, toPictureBlob } from '@features/memo/drawing/open-picture'
import { findSmallPicture, type PictureShape } from '@features/memo/page-icon/find-small-picture'
import { toBase64 } from '@shared/memo/lib/base64'

const QUALITY = 0.85
const PROBE_SIDE_PX = 128
const CHANNELS = 4
const FULL = 255

/** Makes an icon of a picture: the square in its middle, small enough to go along with every list. */
export const readIconPicture = async (file: Blob): Promise<MemoIcon> => {
    const picture = await openPictureFile(file)
    const { naturalWidth: width, naturalHeight: height } = picture
    const cut = Math.min(width, height)
    if (cut === 0) throw new Error('the picture has no size')

    const draw = (wanted: number) => {
        const side = Math.min(wanted, cut)
        const canvas = createCanvas(side, side)
        const context = canvas.getContext('2d')
        if (context === null) throw new Error('the browser gave no canvas')
        context.imageSmoothingQuality = 'high'
        context.drawImage(picture, (width - cut) / 2, (height - cut) / 2, cut, cut, 0, 0, side, side)
        return { canvas, context }
    }

    const { canvas, context } = draw(PROBE_SIDE_PX)
    const isOpaque = context
        .getImageData(0, 0, canvas.width, canvas.height)
        .data.every((value, index) => index % CHANNELS !== CHANNELS - 1 || value === FULL)
    const write = ({ side, type }: PictureShape) => toPictureBlob(draw(side).canvas, type, QUALITY)
    const small = await findSmallPicture(write, isOpaque)
    if (small === null) throw new Error('the picture does not get small enough')
    return { type: 'picture', data: `data:${small.type};base64,${toBase64(new Uint8Array(await small.arrayBuffer()))}` }
}
