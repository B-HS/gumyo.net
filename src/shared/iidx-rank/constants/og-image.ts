import { OG_IMAGE_SIZE } from '@shared/lib/og/og-image-size.constant'

/** Shared with every page that has no picture of its own. */
export const IIDX_RANK_OG_IMAGE = { url: '/og', ...OG_IMAGE_SIZE.card, alt: 'IIDX Rank' } as const
