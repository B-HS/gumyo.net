import { SunMoon } from 'lucide-react'
import type { PropsWithChildren } from 'react'

type SeoProps = {
    title?: string
    description?: string
    ogImage?: string
    canonical?: string
}

export const Layout = ({ children, title = '로또 6/45 추첨결과', description, ogImage, canonical }: PropsWithChildren<SeoProps>) => (
    <html lang='ko' data-scroll-behavior='smooth' data-palette='neutral' data-radius='micro'>
        <head>
            <meta charSet='UTF-8' />
            <meta name='viewport' content='width=device-width, initial-scale=1.0' />
            <title>{title}</title>
            {description && <meta name='description' content={description} />}
            <meta name='author' content='Hyunseok Byun' />
            <link rel='icon' href='https://blog.gumyo.net/favicon.ico' />
            {canonical && <link rel='canonical' href={canonical} />}

            <meta property='og:type' content='website' />
            <meta property='og:title' content={title} />
            {description && <meta property='og:description' content={description} />}
            {ogImage && <meta property='og:image' content={ogImage} />}
            {ogImage && <meta property='og:image:width' content='1200' />}
            {ogImage && <meta property='og:image:height' content='630' />}

            <meta name='twitter:card' content='summary_large_image' />
            <meta name='twitter:title' content={title} />
            {description && <meta name='twitter:description' content={description} />}
            {ogImage && <meta name='twitter:image' content={ogImage} />}

            <script src='/theme.js'></script>
            <link rel='stylesheet' href='/globals.css' />
        </head>
        <body className='flex min-h-dvh flex-col'>
            <header className='sp-page-header' data-sticky-chrome='header'>
                <div className='flex items-stretch'>
                    <a href='/' className='flex items-center border-e border-border pe-3 text-sm font-semibold tracking-tight whitespace-nowrap'>
                        로또 6/45
                    </a>
                    <a href='#recent' className='sp-btn border-e border-border' data-variant='ghost' data-size='bar'>
                        최근 회차
                    </a>
                    <a href='#frequency' className='sp-btn border-e border-border' data-variant='ghost' data-size='bar'>
                        번호별 출현
                    </a>
                </div>
                <div className='sp-bar-actions'>
                    <button
                        type='button'
                        data-theme-toggle
                        className='sp-btn border-s border-border'
                        data-variant='ghost'
                        data-size='bar-icon'
                        aria-label='밝기 전환'>
                        <SunMoon size={16} strokeWidth={1.75} aria-hidden />
                    </button>
                </div>
            </header>
            <main className='flex flex-1 flex-col'>{children}</main>
        </body>
    </html>
)
