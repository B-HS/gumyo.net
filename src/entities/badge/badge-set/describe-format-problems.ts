import { getImageScale, type ImageFormat } from '@entities/badge/badge-image/badge-image-path'
import type { Badge } from '@entities/badge/badge-set/badge.schema'
import { isDrawable } from '@shared/badge/constants/image-rule'

export type FormatProblem = { kind: 'error' | 'advice'; message: string }

const DASHED_PATTERN = /(?<![a-z])dashed(?![a-z])/i
const CONIC_PATTERN = /(?<![a-z])conic(?![a-z])/i

const canDraw = (badge: Badge, scale: number) => isDrawable({ ...badge, hasIcon: Boolean(badge.icon || badge.iconUrl) }, scale)

const describeTooLarge = (count: number) =>
    count === 1
        ? '1 badge is too large to draw. Make the badge, its text or its icon smaller.'
        : `${count} badges are too large to draw. Make the badges, their text or their icons smaller.`

const describeTooLargeForScale = (count: number, scale: number) =>
    `${count === 1 ? '1 badge is' : `${count} badges are`} too large for PNG ${scale}x because of ${count === 1 ? 'its' : 'their'} size or icon. Choose a smaller scale or SVG.`

export const describeFormatProblems = (badges: readonly Badge[], format: ImageFormat): readonly FormatProblem[] => {
    const scale = getImageScale(format)
    const drawableBadges = badges.filter((badge) => canDraw(badge, 1))
    const tooLargeCount = badges.length - drawableBadges.length
    const tooLargeForScaleCount = drawableBadges.filter((badge) => !canDraw(badge, scale)).length
    const hasStyle = (pattern: RegExp) => badges.some(({ tailwind, css }) => pattern.test(tailwind) || pattern.test(css))

    return [
        ...(tooLargeCount > 0 ? [{ kind: 'error', message: describeTooLarge(tooLargeCount) } as const] : []),
        ...(tooLargeForScaleCount > 0 ? [{ kind: 'error', message: describeTooLargeForScale(tooLargeForScaleCount, scale) } as const] : []),
        ...(scale > 1 && hasStyle(DASHED_PATTERN)
            ? [{ kind: 'advice', message: 'Thin dashed borders get closer dashes in PNG 2x and 3x. SVG and PNG 1x keep the spacing.' } as const]
            : []),
        ...(format === 'svg' && hasStyle(CONIC_PATTERN)
            ? [{ kind: 'advice', message: 'Conic gradients show fine lines in SVG. PNG draws them smoothly.' } as const]
            : []),
    ]
}
