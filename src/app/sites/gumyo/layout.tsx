import type { FC, PropsWithChildren } from 'react'
import '@app/sites/gumyo/globals.css'
import { DEFAULT_SITE_THEME } from '@shared/constants/site-theme'
import { SHARPENING_LABELS } from '@shared/i18n/sharpening-labels'
import { createRootMetadata } from '@shared/lib/seo/create-root-metadata'
import { ROOT_VIEWPORT } from '@shared/lib/seo/root-viewport.constant'
import { SiteProviders } from '@shared/providers/site-providers.client'
import { getNonce } from '@shared/server/get-nonce'
import { monoFont } from '@shared/ui/fonts'
import { SiteDocument } from '@shared/ui/site-document'

export const metadata = createRootMetadata('gumyo')

export const viewport = ROOT_VIEWPORT

const RootLayout: FC<PropsWithChildren> = async ({ children }) => (
    <SiteDocument lang='ko' className={monoFont.variable} bodyClassName='min-h-dvh bg-background font-sans text-foreground antialiased'>
        <SiteProviders
            theme={DEFAULT_SITE_THEME}
            nonce={await getNonce()}
            hasQuery
            hasTooltip
            toaster={{ containerAriaLabel: SHARPENING_LABELS.ko.toaster.containerAriaLabel }}
            sharpening={{ locale: 'ko', labels: SHARPENING_LABELS.ko }}>
            {children}
        </SiteProviders>
    </SiteDocument>
)

export default RootLayout
