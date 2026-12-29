import type { MetadataRoute } from 'next'
import { SITES } from '@shared/constants/site'
import { APP_PATH } from '@shared/memo/constants/site'

const { name } = SITES.memo

const MANIFEST = {
    name,
    short_name: name,
    start_url: APP_PATH,
    scope: '/',
    display: 'standalone',
    background_color: '#0e0e0e',
    theme_color: '#000000',
    icons: [
        { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
        { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
} satisfies MetadataRoute.Manifest

export const dynamic = 'force-static'

export const GET = () => Response.json(MANIFEST, { headers: { 'Content-Type': 'application/manifest+json' } })
