import localFont from 'next/font/local'

export const monoFont = localFont({
    src: [
        { path: '../../../assets/fonts/jetbrains-mono-latin-400-normal.woff2', weight: '400', style: 'normal' },
        { path: '../../../assets/fonts/jetbrains-mono-latin-500-normal.woff2', weight: '500', style: 'normal' },
        { path: '../../../assets/fonts/jetbrains-mono-latin-600-normal.woff2', weight: '600', style: 'normal' },
    ],
    variable: '--font-jetbrains-mono',
    display: 'swap',
    preload: true,
    adjustFontFallback: false,
})
