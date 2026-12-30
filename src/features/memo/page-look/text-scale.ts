export const TEXT_SIZES = ['small', 'normal', 'large', 'larger'] as const
export const WHOLE_ZOOM = 100

export type TextSize = (typeof TEXT_SIZES)[number]

const SMALL_SCALE = 0.875
const TEXT_SCALE = { small: 0.875, normal: 1, large: 1.125, larger: 1.25 } as const satisfies Record<TextSize, number>

type TextScale = { textSize?: TextSize; zoom?: number; isSmall: boolean }

/** How many times larger than usual the text of a memo is. */
export const getTextScale = ({ textSize = 'normal', zoom = WHOLE_ZOOM, isSmall }: TextScale) =>
    (TEXT_SCALE[textSize] * zoom * (isSmall ? SMALL_SCALE : 1)) / WHOLE_ZOOM
