import 'server-only'
import { ImageResponse } from 'next/og'
import type { ReactElement } from 'react'
import { OG_FONTS } from '@shared/lib/og/og-fonts'
import { OG_IMAGE_SIZE, type OgImageSize } from '@shared/lib/og/og-image-size.constant'

type OgImageResponseOptions = { size?: OgImageSize; cacheControl?: string }

const DEFAULT_CACHE_CONTROL = 'public, s-maxage=3600, stale-while-revalidate=86400'

export const createOgImageResponse = (
    element: ReactElement,
    { size = OG_IMAGE_SIZE.card, cacheControl = DEFAULT_CACHE_CONTROL }: OgImageResponseOptions = {},
) => new ImageResponse(element, { ...size, fonts: OG_FONTS, headers: { 'cache-control': cacheControl } })
