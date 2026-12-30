import type { MetadataRoute } from 'next'
import { SITES } from '@shared/constants/site'
import { createManifestResponse } from '@shared/lib/create-manifest-response'
import { SITE_SHORT_NAME, WARM_THEME_COLOR } from '@shared/scan-cropper/constants/site'
import { SCAN_CROPPER_CATALOGS } from '@shared/scan-cropper/i18n/catalogs'

const { name } = SITES['scan-cropper']
const SMALL_ICON = { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' }

const MANIFEST = {
    id: '/',
    name,
    short_name: SITE_SHORT_NAME,
    description: SCAN_CROPPER_CATALOGS.en.seo.description,
    start_url: '/',
    scope: '/',
    display: 'standalone',
    display_override: ['standalone', 'minimal-ui'],
    orientation: 'any',
    background_color: WARM_THEME_COLOR,
    theme_color: WARM_THEME_COLOR,
    lang: 'en',
    dir: 'ltr',
    categories: ['productivity', 'utilities', 'photo'],
    icons: [
        { ...SMALL_ICON, purpose: 'any' },
        { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
        { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
    screenshots: [
        { src: '/screenshots/home-wide.png', sizes: '1200x630', type: 'image/png', form_factor: 'wide', label: `${name} home screen` },
        { src: '/screenshots/home-mobile.png', sizes: '390x844', type: 'image/png', form_factor: 'narrow', label: `${name} on a phone` },
    ],
    shortcuts: [
        { name: 'Scan a photo', short_name: 'Scan', url: '/', icons: [SMALL_ICON] },
        { name: 'Install guide', short_name: 'Install', url: '/pwa', icons: [SMALL_ICON] },
    ],
} satisfies MetadataRoute.Manifest

export const dynamic = 'force-static'

export const GET = () => createManifestResponse(MANIFEST)
