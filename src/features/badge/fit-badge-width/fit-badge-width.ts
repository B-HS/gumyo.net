import type { Badge } from '@entities/badge/badge-set/badge.schema'
import { measureOgTextEm } from '@features/og/measure-og-text'
import { getPictureSize, getTextSize, IMAGE_RULE } from '@shared/badge/constants/image-rule'
import { clamp } from '@shared/lib/math'

const SIDE_PADDING = 14
const WIDTH_STEP = 10
const PROPORTIONAL_SAFETY_RATIO = 1.04
const DEFAULT_GAP_RATIO = 0.08
const TAILWIND_SPACING = 4
const MONO_FONT_PATTERN = /\bmono\b/i
const GAP_PATTERN = /(?:^|\s)gap-(\d+(?:\.\d+)?)(?=\s|$)/
const TRACKING_PATTERN = /(?:^|\s)tracking-(tighter|tight|wide|wider|widest)(?=\s|$)/

const LETTER_SPACING_EM = new Map([
    ['tighter', -0.05],
    ['tight', -0.025],
    ['wide', 0.025],
    ['wider', 0.05],
    ['widest', 0.1],
])

const measureText = ({
    text,
    font,
    googleFont,
    tailwind,
    height,
    fontSize,
}: Pick<Badge, 'text' | 'font' | 'googleFont' | 'tailwind' | 'height' | 'fontSize'>) => {
    const isMono = MONO_FONT_PATTERN.test(googleFont.trim() || font)
    const letterSpacing = LETTER_SPACING_EM.get(TRACKING_PATTERN.exec(tailwind)?.[1] ?? '')
    const width = measureOgTextEm(text.trim(), isMono ? 'mono' : 'sans', letterSpacing) * getTextSize({ height, fontSize })

    return isMono ? width : width * PROPORTIONAL_SAFETY_RATIO
}

const getGap = ({ tailwind, height }: Pick<Badge, 'tailwind' | 'height'>) => {
    const spacing = GAP_PATTERN.exec(tailwind)?.[1]

    return spacing === undefined ? Math.round(height * DEFAULT_GAP_RATIO) : Number(spacing) * TAILWIND_SPACING
}

/** Returns the width that holds the text and the icon, in steps of 10px. Letter spacing and gap are read from `tracking-*` and `gap-*`, not from `css`. */
export const fitBadgeWidth = (badge: Omit<Badge, 'id' | 'width'>) => {
    const hasIcon = Boolean(badge.icon || badge.iconUrl)
    const iconWidth = hasIcon ? getPictureSize(badge) : 0
    const gap = hasIcon && badge.text.trim() ? getGap(badge) : 0
    const width = Math.round(measureText(badge) + iconWidth + gap + SIDE_PADDING * 2)

    return clamp(Math.ceil(width / WIDTH_STEP) * WIDTH_STEP, IMAGE_RULE.SIDE_MIN, IMAGE_RULE.SIDE_MAX)
}
