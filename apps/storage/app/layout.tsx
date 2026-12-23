import type { Metadata } from 'next'
import { type FC, type PropsWithChildren, Suspense } from 'react'
import { BRAND_NAME } from '@shared/constant/brand'
import { AppUiProvider } from '@shared/provider/app-ui-provider'
import { LocaleResolver } from '@shared/provider/locale-resolver'
import { QueryProvider } from '@shared/provider/query-provider'
import { ThemeProvider } from '@shared/provider/theme-provider'
import '@app/globals.css'

export const metadata: Metadata = {
    title: { default: BRAND_NAME, template: `%s | ${BRAND_NAME}` },
    description: '빠르고 안전한 클라우드 스토리지. 파일을 한 곳에서 깔끔하게 관리하세요.',
    openGraph: {
        title: BRAND_NAME,
        description: '빠르고 안전한 클라우드 스토리지',
        type: 'website',
        locale: 'ko_KR',
    },
    robots: { index: true, follow: true },
}

const RootLayout: FC<PropsWithChildren> = ({ children }) => (
    <html lang='ko' data-scroll-behavior='smooth' data-palette='neutral' data-radius='micro' suppressHydrationWarning>
        <body>
            <ThemeProvider>
                <Suspense>
                    <LocaleResolver>
                        <QueryProvider>
                            <AppUiProvider>{children}</AppUiProvider>
                        </QueryProvider>
                    </LocaleResolver>
                </Suspense>
            </ThemeProvider>
        </body>
    </html>
)

export default RootLayout
