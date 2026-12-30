import type { MetadataRoute } from 'next'
import { SITES } from '@shared/constants/site'
import { createManifestResponse } from '@shared/lib/create-manifest-response'
import { MAIL_DESCRIPTION } from '@shared/mail/constants/site'

const { name } = SITES.mail

const MANIFEST = {
    name,
    short_name: name,
    description: MAIL_DESCRIPTION,
    start_url: '/',
    display: 'standalone',
    background_color: '#0e0e0e',
    theme_color: '#000000',
    icons: [
        { src: '/icons/icon-192x192.png', sizes: '192x192', type: 'image/png' },
        { src: '/icons/icon-512x512.png', sizes: '512x512', type: 'image/png' },
    ],
} satisfies MetadataRoute.Manifest

export const dynamic = 'force-static'

export const GET = () => createManifestResponse(MANIFEST)
