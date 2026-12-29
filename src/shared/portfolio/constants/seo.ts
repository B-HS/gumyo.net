import { OWNER } from '@shared/constants/site'
import { OG_IMAGE_SIZE } from '@shared/lib/og/og-image-size.constant'
import type { SocialImage } from '@shared/lib/seo/create-page-metadata'

export const PORTFOLIO_TITLE = `Portfolio | ${OWNER.name}`

export const PORTFOLIO_TITLE_TEMPLATE = `%s | ${OWNER.name}`

export const PORTFOLIO_IMAGE = {
    url: '/og/site',
    ...OG_IMAGE_SIZE.card,
    alt: `${OWNER.name} — Portfolio`,
    type: 'image/png',
} as const satisfies SocialImage

export const PORTFOLIO_KEYWORDS = [
    OWNER.name,
    '변현석',
    'ビョン・ヒョンソク',
    'Portfolio',
    'Frontend Engineer',
    'AI Engineer',
    'Flunti',
    'gumyo.net',
    'b-hub',
    'Sharpening',
    'TAIDE',
    'Next.js',
    'React',
]
