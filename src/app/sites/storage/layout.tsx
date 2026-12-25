import type { FC, PropsWithChildren } from 'react'
import '@app/sites/storage/globals.css'
import { SITES } from '@shared/constants/site'
import { OPEN_GRAPH_LOCALE } from '@shared/i18n/locale'
import { createRootMetadata } from '@shared/lib/seo/create-root-metadata'
import { ROOT_VIEWPORT } from '@shared/lib/seo/root-viewport.constant'
import { getStorageLocale } from '@shared/storage/i18n/get-storage-locale'
import { StorageProviders } from '@shared/storage/providers/storage-providers.client'
import { monoFont } from '@shared/ui/fonts'
import { SiteDocument } from '@shared/ui/site-document'
import { StorageFrame } from '@widgets/storage/app-shell/storage-frame.client'

const { name, defaultLocale } = SITES.storage

export const metadata = createRootMetadata('storage', {
    description: '빠르고 안전한 클라우드 스토리지. 파일을 한 곳에서 깔끔하게 관리하세요.',
    overrides: {
        openGraph: {
            title: name,
            description: '빠르고 안전한 클라우드 스토리지',
            type: 'website',
            siteName: name,
            locale: OPEN_GRAPH_LOCALE[defaultLocale],
        },
    },
})

export const viewport = ROOT_VIEWPORT

const RootLayout: FC<PropsWithChildren> = async ({ children }) => {
    const locale = await getStorageLocale()

    return (
        <SiteDocument lang={locale} className={monoFont.variable}>
            <StorageProviders initialLocale={locale}>
                <StorageFrame>{children}</StorageFrame>
            </StorageProviders>
        </SiteDocument>
    )
}

export default RootLayout
