import { clamp } from '@shared/lib/math'

/** A part of a picture in shares of its width and height. */
export type Crop = { left: number; top: number; right: number; bottom: number }

export const CROP_HANDLES = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'] as const

export type CropHandle = (typeof CROP_HANDLES)[number]

export const CROP_SHAPES = { free: null, square: 1, photo: 4 / 3, tall: 3 / 4, wide: 16 / 9 } as const

export type CropShape = keyof typeof CROP_SHAPES

export const WHOLE: Crop = { left: 0, top: 0, right: 1, bottom: 1 }

const MIN_SHARE = 0.04

/** The largest part of a shape in the middle of a picture. Both are given as width divided by height. */
export const fitCrop = (shape: number | null, picture: number): Crop => {
    if (shape === null) return WHOLE
    const width = Math.min(1, shape / picture)
    const height = Math.min(1, picture / shape)
    return { left: (1 - width) / 2, top: (1 - height) / 2, right: (1 + width) / 2, bottom: (1 + height) / 2 }
}

export const moveCrop = ({ left, top, right, bottom }: Crop, x: number, y: number): Crop => {
    const byX = clamp(x, -left, 1 - right)
    const byY = clamp(y, -top, 1 - bottom)
    return { left: left + byX, top: top + byY, right: right + byX, bottom: bottom + byY }
}

/** Drags an edge or a corner. With a shape the opposite corner stays, and the height follows the width. */
export const resizeCrop = (crop: Crop, handle: CropHandle, x: number, y: number, shape: number | null, picture: number): Crop => {
    const next = {
        left: handle.includes('w') ? clamp(crop.left + x, 0, crop.right - MIN_SHARE) : crop.left,
        right: handle.includes('e') ? clamp(crop.right + x, crop.left + MIN_SHARE, 1) : crop.right,
        top: handle.includes('n') ? clamp(crop.top + y, 0, crop.bottom - MIN_SHARE) : crop.top,
        bottom: handle.includes('s') ? clamp(crop.bottom + y, crop.top + MIN_SHARE, 1) : crop.bottom,
    }
    if (shape === null) return next
    const heightPerWidth = picture / shape
    const room = handle.includes('n') ? crop.bottom : 1 - crop.top
    const width = Math.min(next.right - next.left, room / heightPerWidth)
    const height = width * heightPerWidth
    return {
        left: handle.includes('w') ? crop.right - width : crop.left,
        right: handle.includes('w') ? crop.right : crop.left + width,
        top: handle.includes('n') ? crop.bottom - height : crop.top,
        bottom: handle.includes('n') ? crop.bottom : crop.top + height,
    }
}

/** Where a part lies after the picture was turned by a quarter to the right. */
export const turnCrop = ({ left, top, right, bottom }: Crop): Crop => ({ left: 1 - bottom, top: left, right: 1 - top, bottom: right })
