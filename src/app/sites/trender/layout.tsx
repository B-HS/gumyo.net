import type { FC, PropsWithChildren } from 'react'
import { GoToTopRail } from '@sharpening/core/components/go-to-top'
import '@app/sites/trender/globals.css'
import { DEFAULT_SITE_THEME } from '@shared/constants/site-theme'
import { SHARPENING_LABELS } from '@shared/i18n/sharpening-labels'
import { createRootMetadata } from '@shared/lib/seo/create-root-metadata'
import { ROOT_VIEWPORT } from '@shared/lib/seo/root-viewport.constant'
import { SiteProviders } from '@shared/providers/site-providers.client'
import { getNonce } from '@shared/server/get-nonce'
import { monoFont } from '@shared/ui/fonts'
import { PageScrollTools } from '@shared/ui/page-scroll-tools'
import { SiteDocument } from '@shared/ui/site-document'
import { TrenderHeader } from '@widgets/trender/site-header/site-header'

const NO_INDEX_ROBOTS = { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false, noimageindex: true } }

export const metadata = createRootMetadata('trender', {
    description: 'AI 트렌드 — 기사 · 리포트 · 기업 소식',
    overrides: { robots: NO_INDEX_ROBOTS },
})

const SHARPENING = { locale: 'ko', labels: SHARPENING_LABELS.ko } as const

export const viewport = ROOT_VIEWPORT

const RootLayout: FC<PropsWithChildren> = async ({ children }) => (
    <SiteDocument lang='ko' className={monoFont.variable} bodyClassName='flex min-h-dvh flex-col'>
        <SiteProviders theme={DEFAULT_SITE_THEME} nonce={await getNonce()} hasQuery hasTooltip toaster={{}} sharpening={SHARPENING}>
            <TrenderHeader />
            <main className='flex flex-1 flex-col'>{children}</main>
            <GoToTopRail />
            <PageScrollTools goToTopLabel='맨 위로' />
        </SiteProviders>
    </SiteDocument>
)

export default RootLayout
