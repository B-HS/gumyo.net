import type { FC, PropsWithChildren } from 'react'

type SiteDocumentProps = PropsWithChildren<{
    lang: string
    palette?: 'neutral' | 'warm'
    fixedTheme?: 'light'
    className?: string
    bodyClassName?: string
}>

export const SiteDocument: FC<SiteDocumentProps> = ({ lang, palette = 'neutral', fixedTheme, className, bodyClassName, children }) => (
    <html
        lang={lang}
        data-scroll-behavior='smooth'
        data-palette={palette}
        data-radius='micro'
        data-theme={fixedTheme}
        className={className}
        suppressHydrationWarning>
        <body className={bodyClassName}>{children}</body>
    </html>
)
