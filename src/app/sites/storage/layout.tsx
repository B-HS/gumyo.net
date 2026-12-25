import type { FC, PropsWithChildren } from 'react'
import '@app/sites/storage/globals.css'
import { DEFAULT_SITE_THEME } from '@shared/constants/site-theme'
import { createRootMetadata } from '@shared/lib/seo/create-root-metadata'
import { ROOT_VIEWPORT } from '@shared/lib/seo/root-viewport.constant'
import { SiteProviders } from '@shared/providers/site-providers.client'
import { STORAGE_CATALOGS } from '@shared/storage/i18n/catalogs'
import { getStorageLocale } from '@shared/storage/i18n/get-storage-locale'
import { monoFont } from '@shared/ui/fonts'
import { SiteDocument } from '@shared/ui/site-document'

const TOASTER_OFFSET = { bottom: 'calc(var(--sp-dim-sub-bar-height) + 16px)' }

export const metadata = createRootMetadata('storage', {
    description: '빠르고 안전한 클라우드 스토리지. 파일을 한 곳에서 깔끔하게 관리하세요.',
})

export const viewport = ROOT_VIEWPORT

const RootLayout: FC<PropsWithChildren> = async ({ children }) => {
    const locale = await getStorageLocale()

    return (
        <SiteDocument lang={locale} className={monoFont.variable}>
            <SiteProviders
                theme={DEFAULT_SITE_THEME}
                hasQuery
                hasTooltip
                toaster={{
                    offset: TOASTER_OFFSET,
                    mobileOffset: TOASTER_OFFSET,
                    containerAriaLabel: STORAGE_CATALOGS[locale].ui.notifications,
                }}>
                {children}
            </SiteProviders>
        </SiteDocument>
    )
}

export default RootLayout
