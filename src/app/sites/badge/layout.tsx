import type { FC, PropsWithChildren } from 'react'
import '@app/sites/badge/globals.css'
import { DEFAULT_SITE_THEME } from '@shared/constants/site-theme'
import { SHARPENING_LABELS } from '@shared/i18n/sharpening-labels'
import { createRootMetadata } from '@shared/lib/seo/create-root-metadata'
import { ROOT_VIEWPORT } from '@shared/lib/seo/root-viewport.constant'
import { SiteProviders } from '@shared/providers/site-providers.client'
import { monoFont } from '@shared/ui/fonts'
import { SiteDocument } from '@shared/ui/site-document'

export const metadata = createRootMetadata('badge')

export const viewport = ROOT_VIEWPORT

const RootLayout: FC<PropsWithChildren> = ({ children }) => (
    <SiteDocument lang='en' className={monoFont.variable} bodyClassName='flex min-h-dvh flex-col'>
        <SiteProviders theme={DEFAULT_SITE_THEME} hasQuery hasTooltip toaster={{}} sharpening={{ locale: 'en', labels: SHARPENING_LABELS.en }}>
            {children}
        </SiteProviders>
    </SiteDocument>
)

export default RootLayout
