import type { FC, PropsWithChildren } from 'react'
import '@app/sites/luck/globals.css'
import { NumberSelectionProvider } from '@features/luck/number-selection/number-selection-provider'
import { SiteAnalytics } from '@features/site-analytics/site-analytics.client'
import { DEFAULT_SITE_THEME } from '@shared/constants/site-theme'
import { createRootMetadata } from '@shared/lib/seo/create-root-metadata'
import { ROOT_VIEWPORT } from '@shared/lib/seo/root-viewport.constant'
import { SiteProviders } from '@shared/providers/site-providers.client'
import { monoFont } from '@shared/ui/fonts'
import { PageScrollTools } from '@shared/ui/page-scroll-tools'
import { SiteDocument } from '@shared/ui/site-document'

const GA_MEASUREMENT_ID = 'G-ZGQ68JZRN6'

export const metadata = createRootMetadata('luck', { title: '로또 6/45 추첨결과' })

export const viewport = ROOT_VIEWPORT

const RootLayout: FC<PropsWithChildren> = ({ children }) => (
    <SiteDocument lang='ko' className={monoFont.variable} bodyClassName='flex min-h-dvh flex-col'>
        <SiteProviders theme={DEFAULT_SITE_THEME} hasTooltip>
            <NumberSelectionProvider>{children}</NumberSelectionProvider>
            <PageScrollTools goToTopLabel='맨 위로' />
        </SiteProviders>
        <SiteAnalytics site='luck' measurementId={GA_MEASUREMENT_ID} />
    </SiteDocument>
)

export default RootLayout
