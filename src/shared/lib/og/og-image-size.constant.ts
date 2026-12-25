export type OgImageSize = { width: number; height: number }

export const OG_IMAGE_VARIANTS = ['card', 'wide', 'standard', 'square'] as const

export type OgImageVariant = (typeof OG_IMAGE_VARIANTS)[number]

export const OG_IMAGE_SIZE = {
    card: { width: 1200, height: 630 },
    wide: { width: 1200, height: 675 },
    standard: { width: 1200, height: 900 },
    square: { width: 1200, height: 1200 },
} as const satisfies Record<OgImageVariant, OgImageSize>
