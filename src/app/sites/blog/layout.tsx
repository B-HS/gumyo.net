import type { FC, PropsWithChildren } from 'react'
import '@app/sites/blog/globals.css'
import { DEFAULT_SITE_THEME } from '@shared/constants/site-theme'
import { createRootMetadata } from '@shared/lib/seo/create-root-metadata'
import { ROOT_VIEWPORT } from '@shared/lib/seo/root-viewport.constant'
import { SiteProviders } from '@shared/providers/site-providers.client'
import { monoFont } from '@shared/ui/fonts'
import { SiteDocument } from '@shared/ui/site-document'

const TOASTER = {
    position: 'top-center',
    offset: { top: 'calc(var(--sp-dim-header-height) + 0.5rem)' },
    mobileOffset: { top: 'calc(var(--sp-dim-header-height-mobile) + 0.5rem)' },
} as const

export const metadata = createRootMetadata('blog', { description: 'Frontend Engineer Blog - Next.js, React, TypeScript' })

export const viewport = ROOT_VIEWPORT

const RootLayout: FC<PropsWithChildren> = ({ children }) => (
    <SiteDocument lang='ko' className={monoFont.variable} bodyClassName='flex min-h-dvh flex-col bg-background text-foreground antialiased'>
        <SiteProviders theme={DEFAULT_SITE_THEME} hasQuery hasTooltip toaster={TOASTER}>
            {children}
        </SiteProviders>
    </SiteDocument>
)

export default RootLayout
