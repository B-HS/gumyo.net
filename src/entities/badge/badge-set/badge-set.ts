import type { Badge } from '@entities/badge/badge-set/badge.schema'
import { LOCAL_FONTS } from '@shared/badge/constants/font-options'
import { ICON_OPTIONS } from '@shared/badge/constants/icon-options'

type BadgeSize = Pick<Badge, 'height' | 'corner' | 'fontWeight'>

const DEFAULT_SIZE: BadgeSize = { height: 50, corner: 'rounded', fontWeight: 600 }
const DEFAULT_COLORS = { backgroundColor: '#777777', color: '#ffffff' } as const

/** Returns the closest weight that the font of the badge has. Google Fonts keep the given weight. */
export const getNearestFontWeight = (fontWeight: number, { font, googleFont }: Pick<Badge, 'font' | 'googleFont'>) => {
    const weights = googleFont.trim() ? [] : (LOCAL_FONTS.find(({ name }) => name === font)?.weights ?? [])

    return weights.toSorted((a, b) => Math.abs(a - fontWeight) - Math.abs(b - fontWeight))[0] ?? fontWeight
}

const applySize = (badge: Badge, { height, corner, fontWeight }: BadgeSize) => ({
    ...badge,
    height,
    corner,
    fontWeight: getNearestFontWeight(fontWeight, badge),
})

export const createBadgeWithId = (id: string, icon: string, width: number, base = DEFAULT_SIZE) => {
    const option = ICON_OPTIONS.find(({ value }) => value === icon)

    return applySize(
        {
            ...DEFAULT_SIZE,
            id,
            text: option?.label ?? '',
            icon: option?.value ?? '',
            iconUrl: '',
            iconSize: 28,
            font: 'JetBrains Mono',
            googleFont: '',
            fontSize: 32,
            color: option?.color ?? DEFAULT_COLORS.color,
            backgroundColor: option?.backgroundColor ?? DEFAULT_COLORS.backgroundColor,
            width,
            tailwind: 'gap-2 tracking-tighter',
            css: '',
        },
        base,
    )
}

export const createBadge = (icon: string, width: number, base?: BadgeSize) => createBadgeWithId(crypto.randomUUID(), icon, width, base)

export const updateBadge = (badges: readonly Badge[], id: string, changes: Partial<Omit<Badge, 'id'>>): readonly Badge[] =>
    badges.map((badge) => (badge.id === id ? { ...badge, ...changes } : badge))

export const removeBadge = (badges: readonly Badge[], id: string): readonly Badge[] => badges.filter((badge) => badge.id !== id)

/** Puts the copy right after the original. Pass `copyId` to select the copy afterwards. */
export const duplicateBadge = (badges: readonly Badge[], id: string, copyId: string = crypto.randomUUID()): readonly Badge[] =>
    badges.flatMap((badge) => (badge.id === id ? [badge, { ...badge, id: copyId }] : [badge]))

export const moveBadge = (badges: readonly Badge[], id: string, step: -1 | 1): readonly Badge[] => {
    const index = badges.findIndex((badge) => badge.id === id)
    const badge = badges[index]
    const neighbor = badges[index + step]
    if (!badge || !neighbor) return badges

    return badges.with(index, neighbor).with(index + step, badge)
}

export const applySizeToAll = (badges: readonly Badge[], id: string): readonly Badge[] => {
    const source = badges.find((badge) => badge.id === id)
    if (!source) return badges

    return badges.map((badge) => (badge.id === id ? badge : applySize(badge, source)))
}
