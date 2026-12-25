import type { FC, PropsWithChildren } from 'react'
import '@app/sites/calendar/globals.css'
import { CALENDAR_OG_IMAGE } from '@shared/calendar/constants/og-image'
import { CALENDAR_DESCRIPTION } from '@shared/calendar/constants/site-description'
import { DEFAULT_SITE_THEME } from '@shared/constants/site-theme'
import { createRootMetadata } from '@shared/lib/seo/create-root-metadata'
import { ROOT_VIEWPORT } from '@shared/lib/seo/root-viewport.constant'
import { SiteProviders } from '@shared/providers/site-providers.client'
import { monoFont } from '@shared/ui/fonts'
import { SiteDocument } from '@shared/ui/site-document'

export const metadata = createRootMetadata('calendar', { description: CALENDAR_DESCRIPTION, image: CALENDAR_OG_IMAGE })

export const viewport = ROOT_VIEWPORT

const RootLayout: FC<PropsWithChildren> = ({ children }) => (
    <SiteDocument lang='ko' className={monoFont.variable} bodyClassName='tabular-nums'>
        <SiteProviders theme={{ ...DEFAULT_SITE_THEME, hasHotkey: true }} hasQuery hasTooltip toaster={{}}>
            {children}
        </SiteProviders>
    </SiteDocument>
)

export default RootLayout
