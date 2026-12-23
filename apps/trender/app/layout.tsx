import { GoToTop } from '@sharpening/core/components/go-to-top'
import { Toaster } from '@sharpening/core/components/toast'
import { VirtualScroll } from '@sharpening/core/components/virtual-scroll'
import { Analytics } from '@vercel/analytics/next'
import type { Metadata } from 'next'
import type { FC, PropsWithChildren } from 'react'
import { TanstackQueryProvider } from '@lib/providers/tanstack-query-provider'
import { ThemeProvider } from '@lib/providers/theme-provider'
import { LayoutHeader } from '@widgets/layout/header'
import '@app/globals.css'

export const metadata: Metadata = {
    title: {
        default: 'Trender',
        template: '%s | Trender',
    },
    description: 'AI 트렌드 — 기사 · 리포트 · 기업 소식',
    robots: {
        index: false,
        follow: false,
        nocache: true,
        googleBot: { index: false, follow: false, noimageindex: true },
    },
}

const Layout: FC<PropsWithChildren> = ({ children }) => (
    <html lang='ko' data-scroll-behavior='smooth' data-palette='neutral' data-radius='micro' suppressHydrationWarning>
        <body className='flex min-h-dvh flex-col'>
            <ThemeProvider attribute={['class', 'data-theme']} defaultTheme='system' enableSystem disableTransitionOnChange>
                <TanstackQueryProvider>
                    <LayoutHeader />
                    <main className='flex flex-1 flex-col'>{children}</main>
                </TanstackQueryProvider>
                <VirtualScroll mode='window' orientation='vertical' />
                <GoToTop />
                <Toaster position='top-center' />
            </ThemeProvider>
            <Analytics />
        </body>
    </html>
)

export default Layout
