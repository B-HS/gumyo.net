import type { FC, PropsWithChildren } from 'react'
import '@app/sites/memo/globals.css'
import { SITES } from '@shared/constants/site'
import { createRootMetadata } from '@shared/lib/seo/create-root-metadata'
import { NO_INDEX_ROBOTS } from '@shared/lib/seo/create-page-metadata'
import { ROOT_VIEWPORT } from '@shared/lib/seo/root-viewport.constant'
import { MEMO_CATALOGS } from '@shared/memo/i18n/catalogs'
import { getMemoLocale } from '@shared/memo/i18n/get-memo-locale'
import { MemoProviders } from '@shared/memo/providers/memo-providers.client'
import { getNonce } from '@shared/server/get-nonce'
import { monoFont } from '@shared/ui/fonts'
import { SiteDocument } from '@shared/ui/site-document'

export const generateMetadata = async () => {
    const locale = await getMemoLocale()
    return createRootMetadata('memo', {
        description: MEMO_CATALOGS[locale].memo.appDescription,
        locale,
        overrides: {
            robots: NO_INDEX_ROBOTS,
            icons: { icon: '/favicon.ico', apple: '/icons/apple-touch-icon.png' },
            manifest: '/manifest.webmanifest',
            appleWebApp: { capable: true, statusBarStyle: 'default', title: SITES.memo.name },
        },
    })
}

export const viewport = ROOT_VIEWPORT

const RootLayout: FC<PropsWithChildren> = async ({ children }) => {
    const [locale, nonce] = await Promise.all([getMemoLocale(), getNonce()])

    return (
        <SiteDocument lang={locale} className={monoFont.variable}>
            <MemoProviders initialLocale={locale} nonce={nonce}>
                {children}
            </MemoProviders>
        </SiteDocument>
    )
}

export default RootLayout
