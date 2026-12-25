import { z } from 'zod'
import type { Badge } from '@entities/badge/badge-set/badge.schema'
import { getTextSize } from '@shared/badge/constants/image-rule'

const TAILWIND_SPACING = 4
const REM_PX = 16
const GAP_PATTERN = /(?:^|\s)gap-(?:x-)?(?:(\d+(?:\.\d+)?)|(px)|\[([^\]\s]+)\])(?=\s|$)/
const TRACKING_PATTERN = /(?:^|\s)tracking-(?:(tighter|tight|normal|wide|wider|widest)|\[([^\]\s]+)\])(?=\s|$)/
const LENGTH_PATTERN = /^(-?(?:\d+(?:\.\d+)?|\.\d+))(px|em|rem)?$/

const LETTER_SPACING_EM = new Map([
    ['tighter', -0.05],
    ['tight', -0.025],
    ['normal', 0],
    ['wide', 0.025],
    ['wider', 0.05],
    ['widest', 0.1],
])

const spacingStyleSchema = z.object({ letterSpacing: z.unknown(), gap: z.unknown(), columnGap: z.unknown() }).partial()

const readStyle = (css: string) => {
    try {
        return spacingStyleSchema.safeParse(JSON.parse(css)).data ?? {}
    } catch {
        return {}
    }
}

const parseLength = (value: unknown, textSize: number) => {
    if (typeof value === 'number') return value
    const [, amount, unit] = (typeof value === 'string' ? LENGTH_PATTERN.exec(value.trim()) : null) ?? []
    if (amount === undefined) return null
    if (unit === 'em') return Number(amount) * textSize

    return unit === 'rem' ? Number(amount) * REM_PX : Number(amount)
}

const readTailwindGap = (tailwind: string, textSize: number) => {
    const [, spacing, pixel, custom] = GAP_PATTERN.exec(tailwind) ?? []
    if (spacing !== undefined) return Number(spacing) * TAILWIND_SPACING

    return pixel === undefined ? parseLength(custom, textSize) : 1
}

const readTailwindLetterSpacing = (tailwind: string, textSize: number) => {
    const [, name, custom] = TRACKING_PATTERN.exec(tailwind) ?? []

    return name === undefined ? parseLength(custom, textSize) : (LETTER_SPACING_EM.get(name) ?? 0) * textSize
}

/** Reads the gap and the letter spacing in pixels. `css` wins over `tailwind`, and `null` means that neither sets the value. */
export const readBadgeSpacing = ({ tailwind, css, height, fontSize }: Pick<Badge, 'tailwind' | 'css' | 'height' | 'fontSize'>) => {
    const textSize = getTextSize({ height, fontSize })
    const { letterSpacing, gap, columnGap } = readStyle(css)

    return {
        gap: parseLength(columnGap, textSize) ?? parseLength(gap, textSize) ?? readTailwindGap(tailwind, textSize),
        letterSpacing: parseLength(letterSpacing, textSize) ?? readTailwindLetterSpacing(tailwind, textSize),
    }
}
