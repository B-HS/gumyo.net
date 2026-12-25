import type { Viewport } from 'next'

export const ROOT_VIEWPORT = {
    themeColor: [
        { media: '(prefers-color-scheme: light)', color: '#f0f0f0' },
        { media: '(prefers-color-scheme: dark)', color: '#0e0e0e' },
    ],
} satisfies Viewport
