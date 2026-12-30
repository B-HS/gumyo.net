import type { Viewport } from 'next'

const COLOR = { light: '#f0f0f0', dark: '#0e0e0e' }

export const ROOT_VIEWPORT = {
    themeColor: [
        { media: '(prefers-color-scheme: light)', color: COLOR.light },
        { media: '(prefers-color-scheme: dark)', color: COLOR.dark },
    ],
} satisfies Viewport

/** For the sites that start dark whatever the device prefers. */
export const DARK_ROOT_VIEWPORT = { themeColor: COLOR.dark } satisfies Viewport
