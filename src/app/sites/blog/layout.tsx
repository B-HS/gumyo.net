import type { FC, PropsWithChildren } from 'react'
import '@app/sites/blog/globals.css'
import { getSiteSettings } from '@entities/site-settings/site-settings'
import { BlogAnalytics } from '@features/blog/analytics/blog-analytics'
import { buildRootMetadata } from '@features/blog/seo/site-metadata'
import { getEnv } from '@shared/blog/server/env'
import { DEFAULT_SITE_THEME } from '@shared/constants/site-theme'
import { ROOT_VIEWPORT } from '@shared/lib/seo/root-viewport.constant'
import { SiteProviders } from '@shared/providers/site-providers.client'
import { monoFont } from '@shared/ui/fonts'
import { PageScrollTools } from '@shared/ui/page-scroll-tools'
import { SiteDocument } from '@shared/ui/site-document'
import { BlogSiteHeader } from '@widgets/blog/site-header/site-header'

export const generateMetadata = async () => buildRootMetadata(await getSiteSettings())

export const viewport = ROOT_VIEWPORT

const RootLayout: FC<PropsWithChildren> = ({ children }) => (
    <SiteDocument lang='ko' className={monoFont.variable} bodyClassName='flex min-h-dvh flex-col bg-background text-foreground antialiased'>
        <SiteProviders theme={DEFAULT_SITE_THEME} hasQuery hasTooltip toaster={{}}>
            <BlogSiteHeader />
            {children}
            <PageScrollTools goToTopLabel='맨 위로 이동' />
        </SiteProviders>
        <BlogAnalytics isEnabled={getEnv().ANALYTICS_ENABLED} />
    </SiteDocument>
)

export default RootLayout
