'use client'

import type { FC, PropsWithChildren } from 'react'
import { ClientLocaleProvider } from '@shared/i18n/client-locale-provider'
import type { Locale } from '@shared/i18n/locale'
import { saveLocaleCookie } from '@shared/i18n/save-locale-cookie'
import { LOCALE_COOKIE_NAME } from '@shared/storage/constants/site'
import { STORAGE_CATALOGS } from '@shared/storage/i18n/catalogs'

type StorageLocaleProviderProps = PropsWithChildren<{ initialLocale: Locale }>

const saveLocale = (locale: Locale) => saveLocaleCookie(LOCALE_COOKIE_NAME, locale)

export const StorageLocaleProvider: FC<StorageLocaleProviderProps> = ({ initialLocale, children }) => (
    <ClientLocaleProvider initialLocale={initialLocale} catalogs={STORAGE_CATALOGS} timeZone='UTC' onLocaleChange={saveLocale}>
        {children}
    </ClientLocaleProvider>
)
