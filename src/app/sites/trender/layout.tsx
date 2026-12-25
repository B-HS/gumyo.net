import type { FC, PropsWithChildren } from 'react'
import '@app/sites/trender/globals.css'
import { DEFAULT_SITE_THEME } from '@shared/constants/site-theme'
import { createRootMetadata } from '@shared/lib/seo/create-root-metadata'
import { ROOT_VIEWPORT } from '@shared/lib/seo/root-viewport.constant'
import { SiteProviders } from '@shared/providers/site-providers.client'
import { monoFont } from '@shared/ui/fonts'
import { SiteDocument } from '@shared/ui/site-document'

const NO_INDEX_ROBOTS = { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false, noimageindex: true } }

export const metadata = createRootMetadata('trender', {
    description: 'AI 트렌드 — 기사 · 리포트 · 기업 소식',
    overrides: { robots: NO_INDEX_ROBOTS },
})

export const viewport = ROOT_VIEWPORT

const RootLayout: FC<PropsWithChildren> = ({ children }) => (
    <SiteDocument lang='ko' className={monoFont.variable} bodyClassName='flex min-h-dvh flex-col'>
        <SiteProviders theme={DEFAULT_SITE_THEME} hasQuery hasTooltip toaster={{ position: 'top-center' }}>
            {children}
        </SiteProviders>
    </SiteDocument>
)

export default RootLayout
