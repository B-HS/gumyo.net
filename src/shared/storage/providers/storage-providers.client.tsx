'use client'

import type { FC, PropsWithChildren } from 'react'
import type { Locale } from '@shared/i18n/locale'
import { StorageLocaleProvider } from '@shared/storage/providers/storage-locale-provider.client'
import { StorageSiteProviders } from '@shared/storage/providers/storage-site-providers.client'

type StorageProvidersProps = PropsWithChildren<{ initialLocale: Locale }>

export const StorageProviders: FC<StorageProvidersProps> = ({ initialLocale, children }) => (
    <StorageLocaleProvider initialLocale={initialLocale}>
        <StorageSiteProviders>{children}</StorageSiteProviders>
    </StorageLocaleProvider>
)
