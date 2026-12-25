import type { FC, PropsWithChildren } from 'react'
import '@app/sites/keyboard-studio/globals.css'
import { DEFAULT_SITE_THEME } from '@shared/constants/site-theme'
import { createRootMetadata } from '@shared/lib/seo/create-root-metadata'
import { ROOT_VIEWPORT } from '@shared/lib/seo/root-viewport.constant'
import { SiteProviders } from '@shared/providers/site-providers.client'
import { monoFont } from '@shared/ui/fonts'
import { SiteDocument } from '@shared/ui/site-document'

const DESCRIPTION =
    'Keyboard Studio turns Keyboard Layout Editor (KLE) JSON into a live, editable keyboard layout, then generates switch plates (STL, DXF, SVG, JSCAD) and KiCad PCB projects for handwired and hotswap builds.'

export const metadata = createRootMetadata('keyboard-studio', { description: DESCRIPTION })

export const viewport = ROOT_VIEWPORT

const RootLayout: FC<PropsWithChildren> = ({ children }) => (
    <SiteDocument lang='en' className={monoFont.variable}>
        <SiteProviders theme={DEFAULT_SITE_THEME} hasTooltip toaster={{}}>
            {children}
        </SiteProviders>
    </SiteDocument>
)

export default RootLayout
