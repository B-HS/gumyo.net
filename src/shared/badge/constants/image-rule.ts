export const IMAGE_RULE = {
    SIDE_MIN: 1,
    SIDE_MAX: 4096,
    TEXT_MAX: 1000,
    FONT_SIZE_MIN: 8,
    FONT_SIZE_MAX: 500,
    ICON_SIZE_MAX: 500,
    MAX_PIXELS: 2_000_000,
} as const

type DrawnSize = {
    height: number
    fontSize: number | null
    iconSize: number | null
}

export const getTextSize = ({ height, fontSize }: Pick<DrawnSize, 'height' | 'fontSize'>) => fontSize ?? Math.ceil(height / 2)

export const getPictureSize = (size: DrawnSize) => size.iconSize ?? Math.floor((getTextSize(size) * 6 + 2) / 5)

export const isDrawable = (size: DrawnSize & { width: number; hasIcon: boolean }, scale: number) => {
    const pictureSide = size.hasIcon ? getPictureSize(size) * scale : 0

    return size.width * size.height * scale ** 2 <= IMAGE_RULE.MAX_PIXELS && pictureSide ** 2 <= IMAGE_RULE.MAX_PIXELS
}
