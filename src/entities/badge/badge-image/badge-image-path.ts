import type { Badge } from '@entities/badge/badge-set/badge.schema'
import { SITES } from '@shared/constants/site'

export const IMAGE_FORMATS = ['svg', 'png-1', 'png-2', 'png-3'] as const

export type ImageFormat = (typeof IMAGE_FORMATS)[number]

const IMAGE_SCALE = { 'svg': 1, 'png-1': 1, 'png-2': 2, 'png-3': 3 } as const satisfies Record<ImageFormat, number>

const CORNER_CLASS_NAME = { square: '', rounded: 'rounded', pill: 'rounded-full' } as const satisfies Record<Badge['corner'], string>

export const getImageScale = (format: ImageFormat): number => IMAGE_SCALE[format]

const createImageQuery = (badge: Badge, scale: number) => {
    const tailwind = [CORNER_CLASS_NAME[badge.corner], badge.tailwind.trim()].filter(Boolean).join(' ')
    const query = new URLSearchParams({
        width: String(badge.width),
        height: String(badge.height),
        text: badge.text,
        font: badge.googleFont.trim() || badge.font,
        ...(badge.fontSize !== null && { fontSize: String(badge.fontSize) }),
        fontWeight: String(badge.fontWeight),
        color: badge.color,
        backgroundColor: badge.backgroundColor,
        ...(badge.iconUrl ? { iconUrl: badge.iconUrl } : badge.icon && { icon: badge.icon }),
        ...(badge.iconSize !== null && { iconSize: String(badge.iconSize) }),
        ...(tailwind && { tailwind }),
        ...(badge.css && { css: badge.css }),
        ...(scale > 1 && { scale: String(scale) }),
    })

    return query.toString()
}

export const getBadgeImagePath = (badge: Badge, format: ImageFormat) =>
    `/api/image${format === 'svg' ? '.svg' : ''}?${createImageQuery(badge, getImageScale(format))}`

export const getBadgeImageUrl = (badge: Badge, format: ImageFormat) => `${SITES.badge.origin}${getBadgeImagePath(badge, format)}`
