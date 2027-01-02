import type { FC, PropsWithChildren } from 'react'
import { GoToTopRail } from '@sharpening/core/components/go-to-top'
import '@app/sites/trender/globals.css'
import { SiteAnalytics } from '@features/site-analytics/site-analytics.client'
import { DEFAULT_SITE_THEME } from '@shared/constants/site-theme'
import { SHARPENING_LABELS } from '@shared/i18n/sharpening-labels'
import { PRIVATE_SITE_ROBOTS } from '@shared/lib/seo/create-page-metadata'
import { createRootMetadata } from '@shared/lib/seo/create-root-metadata'
import { ROOT_VIEWPORT } from '@shared/lib/seo/root-viewport.constant'
import { SiteProviders } from '@shared/providers/site-providers.client'
import { getNonce } from '@shared/server/get-nonce'
import { monoFont } from '@shared/ui/fonts'
import { PageScrollTools } from '@shared/ui/page-scroll-tools'
import { SiteDocument } from '@shared/ui/site-document'
import { TrenderHeader } from '@widgets/trender/site-header/site-header'

const GA_MEASUREMENT_ID = 'G-GBJEWLXQ9B'

/** What only the person who logged in sees. */
const PERSONAL_PATHS = ['/login', '/bookmarks']

export const metadata = createRootMetadata('trender', {
    description: 'AI 트렌드 — 기사 · 리포트 · 기업 소식',
    overrides: { robots: PRIVATE_SITE_ROBOTS },
})

const SHARPENING = { locale: 'ko', labels: SHARPENING_LABELS.ko } as const

export const viewport = ROOT_VIEWPORT

const RootLayout: FC<PropsWithChildren> = async ({ children }) => {
    const nonce = await getNonce()

    return (
        <SiteDocument lang='ko' className={monoFont.variable} bodyClassName='flex min-h-dvh flex-col'>
            <SiteProviders theme={DEFAULT_SITE_THEME} nonce={nonce} hasQuery hasTooltip toaster={{}} sharpening={SHARPENING}>
                <TrenderHeader />
                <main className='flex flex-1 flex-col'>{children}</main>
                <GoToTopRail />
                <PageScrollTools goToTopLabel='맨 위로' />
            </SiteProviders>
            <SiteAnalytics site='trender' measurementId={GA_MEASUREMENT_ID} nonce={nonce} excludedPaths={PERSONAL_PATHS} />
        </SiteDocument>
    )
}

export default RootLayout
