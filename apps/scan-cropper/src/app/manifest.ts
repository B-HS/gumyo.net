import type { MetadataRoute } from 'next'
import { MESSAGES } from '@shared/i18n/messages'
import { SITE_NAME } from '@shared/seo/site'

export default function manifest(): MetadataRoute.Manifest {
    return {
        id: '/',
        name: SITE_NAME,
        short_name: 'Photo Scanner',
        description: MESSAGES.en['seo.description'],
        start_url: '/',
        scope: '/',
        display: 'standalone',
        display_override: ['standalone', 'minimal-ui'],
        orientation: 'any',
        background_color: '#f4f2ec',
        theme_color: '#f4f2ec',
        lang: 'en',
        dir: 'ltr',
        categories: ['productivity', 'utilities', 'photo'],
        icons: [
            { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
            { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
            { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
        screenshots: [
            {
                src: '/screenshots/home-wide.png',
                sizes: '1200x630',
                type: 'image/png',
                form_factor: 'wide',
                label: 'Photo Scanner & Cropper home screen',
            },
            {
                src: '/screenshots/home-mobile.png',
                sizes: '390x844',
                type: 'image/png',
                form_factor: 'narrow',
                label: 'Photo Scanner & Cropper on a phone',
            },
        ],
        shortcuts: [
            {
                name: 'Scan a photo',
                short_name: 'Scan',
                url: '/',
                icons: [{ src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' }],
            },
            {
                name: 'Install guide',
                short_name: 'Install',
                url: '/pwa',
                icons: [{ src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' }],
            },
        ],
    }
}
