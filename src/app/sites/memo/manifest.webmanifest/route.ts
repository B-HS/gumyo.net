import type { MetadataRoute } from 'next'
import { SITES } from '@shared/constants/site'
import { APP_PATH, QUICK_NOTE_PATH } from '@shared/memo/constants/site'
import { MEMO_CATALOGS } from '@shared/memo/i18n/catalogs'

const { name } = SITES.memo

const ICON = { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' }

const MANIFEST = {
    name,
    short_name: name,
    start_url: APP_PATH,
    scope: '/',
    display: 'standalone',
    background_color: '#0e0e0e',
    theme_color: '#000000',
    icons: [ICON, { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' }],
    shortcuts: [{ name: MEMO_CATALOGS.ko.memo.quickNote, url: QUICK_NOTE_PATH, icons: [ICON] }],
    share_target: { action: QUICK_NOTE_PATH, method: 'GET', params: { title: 'title', text: 'text', url: 'url' } },
} satisfies MetadataRoute.Manifest

export const dynamic = 'force-static'

export const GET = () => Response.json(MANIFEST, { headers: { 'Content-Type': 'application/manifest+json' } })
