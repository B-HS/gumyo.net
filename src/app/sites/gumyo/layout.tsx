import type { FC, PropsWithChildren } from 'react'
import '@app/sites/gumyo/globals.css'
import { DEFAULT_SITE_THEME } from '@shared/constants/site-theme'
import { createRootMetadata } from '@shared/lib/seo/create-root-metadata'
import { ROOT_VIEWPORT } from '@shared/lib/seo/root-viewport.constant'
import { SiteProviders } from '@shared/providers/site-providers.client'
import { monoFont } from '@shared/ui/fonts'
import { SiteDocument } from '@shared/ui/site-document'

export const metadata = createRootMetadata('gumyo')

export const viewport = ROOT_VIEWPORT

const RootLayout: FC<PropsWithChildren> = ({ children }) => (
    <SiteDocument
        lang='ko'
        className={monoFont.variable}
        bodyClassName='min-h-dvh bg-background md:h-dvh md:overflow-hidden font-sans text-foreground antialiased'>
        <SiteProviders theme={DEFAULT_SITE_THEME} hasQuery hasTooltip>
            {children}
        </SiteProviders>
    </SiteDocument>
)

export default RootLayout
