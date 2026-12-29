import { clamp } from '@shared/lib/math'

export type PictureAlign = 'left' | 'center' | 'right'

const MIN_WIDTH = 0.1
const FULL_WIDTH = 0.98
const ROUNDING = 100
const MAX_HEIGHT_PX = 560
const UNKNOWN_SHAPE = '4 / 3'

/** Shares of the text width that the menu offers. `null` leaves a picture as large as it is. */
export const PICTURE_WIDTHS = [0.25, 0.5, 0.75, 1] as const

export const readWidth = (value: unknown) => (typeof value === 'number' && value > 0 ? Math.min(value, 1) : null)

export const readAlign = (value: unknown): PictureAlign => (value === 'center' || value === 'right' ? value : 'left')

/** The width of a frame that has the shape of its picture before that has arrived. It must not grow wider than the text. Without a chosen width no picture grows beyond its own size. */
export const getFrameStyle = (share: number | null, size: { width: number | null; height: number | null } | null) => {
    if (size === null || size.width === null || size.height === null || size.height === 0)
        return { aspectRatio: UNKNOWN_SHAPE, width: share === null ? '100%' : `${share * 100}%` }
    const { width, height } = size
    const ownWidth = Math.round(Math.min(width, (MAX_HEIGHT_PX * width) / height))
    return { aspectRatio: `${width} / ${height}`, width: share === null ? `${ownWidth}px` : `${share * 100}%` }
}

/** The share of the text width that a picture gets when its edge is dragged to `x`. */
export const getDraggedWidth = (x: number, area: { left: number; width: number }, align: PictureAlign) => {
    const right = area.left + area.width
    const widths: Record<PictureAlign, number> = { left: x - area.left, center: 2 * Math.abs(x - (area.left + area.width / 2)), right: right - x }
    const share = clamp(widths[align] / area.width, MIN_WIDTH, 1)
    return share >= FULL_WIDTH ? 1 : Math.round(share * ROUNDING) / ROUNDING
}
