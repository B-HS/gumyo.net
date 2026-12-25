import type { FC, PropsWithChildren } from 'react'
import '@app/sites/rirekisyo/globals.css'
import { DEFAULT_SITE_THEME } from '@shared/constants/site-theme'
import { SHARPENING_LABELS } from '@shared/i18n/sharpening-labels'
import { createRootMetadata } from '@shared/lib/seo/create-root-metadata'
import { ROOT_VIEWPORT } from '@shared/lib/seo/root-viewport.constant'
import { SiteProviders } from '@shared/providers/site-providers.client'
import { RIREKISYO_MESSAGES } from '@shared/rirekisyo/messages/ja'
import { monoFont } from '@shared/ui/fonts'
import { SiteDocument } from '@shared/ui/site-document'

const NO_INDEX_ROBOTS = { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false, noimageindex: true } }
const TOASTER = { position: 'top-right', offset: { top: '24px' }, mobileOffset: { top: '24px' } } as const
const SHARPENING = { locale: 'ja', labels: SHARPENING_LABELS.ja } as const

export const metadata = createRootMetadata('rirekisyo', {
    description: RIREKISYO_MESSAGES.common.description,
    overrides: { robots: NO_INDEX_ROBOTS },
})

export const viewport = ROOT_VIEWPORT

const RootLayout: FC<PropsWithChildren> = ({ children }) => (
    <SiteDocument lang='ja' className={monoFont.variable} bodyClassName='antialiased'>
        <SiteProviders theme={DEFAULT_SITE_THEME} hasQuery hasTooltip toaster={TOASTER} sharpening={SHARPENING}>
            {children}
        </SiteProviders>
    </SiteDocument>
)

export default RootLayout
