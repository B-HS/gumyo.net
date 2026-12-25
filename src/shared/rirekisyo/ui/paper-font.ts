import { Noto_Serif_JP } from 'next/font/google'

/** `preload` is off because the Japanese parts of the font have no subset name. The browser still takes only the parts that a page uses. */
export const paperFont = Noto_Serif_JP({
    weight: ['400', '700'],
    variable: '--font-noto-serif-jp',
    display: 'swap',
    preload: false,
    adjustFontFallback: false,
})
