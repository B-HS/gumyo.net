import type { FC, PropsWithChildren } from 'react'
import '@app/sites/keyboard-studio/globals.css'
import { SiteAnalytics } from '@features/site-analytics/site-analytics.client'
import { DEFAULT_SITE_THEME } from '@shared/constants/site-theme'
import { SHARPENING_LABELS } from '@shared/i18n/sharpening-labels'
import { SITE_DESCRIPTION } from '@shared/keyboard-studio/constants/site'
import { createRootMetadata } from '@shared/lib/seo/create-root-metadata'
import { ROOT_VIEWPORT } from '@shared/lib/seo/root-viewport.constant'
import { SiteProviders } from '@shared/providers/site-providers.client'
import { monoFont } from '@shared/ui/fonts'
import { SiteDocument } from '@shared/ui/site-document'

const GA_MEASUREMENT_ID = 'G-6EVM8ZV7M4'

const SHARPENING = { locale: 'en', labels: SHARPENING_LABELS.en } as const

export const metadata = createRootMetadata('keyboard-studio', { description: SITE_DESCRIPTION })

export const viewport = ROOT_VIEWPORT

const RootLayout: FC<PropsWithChildren> = ({ children }) => (
    <SiteDocument lang='en' className={monoFont.variable}>
        <SiteProviders theme={DEFAULT_SITE_THEME} hasTooltip toaster={{}} sharpening={SHARPENING}>
            {children}
        </SiteProviders>
        <SiteAnalytics site='keyboard-studio' measurementId={GA_MEASUREMENT_ID} />
    </SiteDocument>
)

export default RootLayout
