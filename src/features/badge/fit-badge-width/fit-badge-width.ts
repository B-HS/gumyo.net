import type { Badge } from '@entities/badge/badge-set/badge.schema'
import { MONOSPACE_ADVANCE_EM } from '@features/badge/fit-badge-width/monospace-advance.constant'
import { readBadgeSpacing } from '@features/badge/fit-badge-width/read-badge-spacing'
import { measureOgTextEm } from '@features/og/measure-og-text'
import { getPictureSize, getTextSize, IMAGE_RULE } from '@shared/badge/constants/image-rule'
import { clamp } from '@shared/lib/math'

const SIDE_PADDING = 14
const WIDTH_STEP = 10
const PROPORTIONAL_SAFETY_RATIO = 1.04
const DEFAULT_GAP_RATIO = 0.08
const MONO_FONT_PATTERN = /\bmono\b/i

const measureText = (
    { text, font, googleFont, height, fontSize }: Pick<Badge, 'text' | 'font' | 'googleFont' | 'height' | 'fontSize'>,
    letterSpacing: number,
) => {
    const fontName = googleFont.trim() || font
    const advanceEm = MONOSPACE_ADVANCE_EM.get(fontName.toLowerCase())
    const isMono = advanceEm !== undefined || MONO_FONT_PATTERN.test(fontName)
    const textSize = getTextSize({ height, fontSize })
    const width = measureOgTextEm(text.trim(), isMono ? 'mono' : 'sans', letterSpacing / textSize, advanceEm) * textSize

    return isMono ? width : width * PROPORTIONAL_SAFETY_RATIO
}

/** Returns the width that holds the text and the icon, in steps of 10px. Letter spacing and gap are read from `css` and `tailwind`. */
export const fitBadgeWidth = (badge: Omit<Badge, 'id' | 'width'>) => {
    const spacing = readBadgeSpacing(badge)
    const hasIcon = Boolean(badge.icon || badge.iconUrl)
    const iconWidth = hasIcon ? getPictureSize(badge) : 0
    const gap = hasIcon && badge.text.trim() ? (spacing.gap ?? Math.round(badge.height * DEFAULT_GAP_RATIO)) : 0
    const width = Math.round(measureText(badge, spacing.letterSpacing ?? 0) + iconWidth + gap + SIDE_PADDING * 2)

    return clamp(Math.ceil(width / WIDTH_STEP) * WIDTH_STEP, IMAGE_RULE.SIDE_MIN, IMAGE_RULE.SIDE_MAX)
}
