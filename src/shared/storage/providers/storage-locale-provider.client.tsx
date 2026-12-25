'use client'

import type { FC, PropsWithChildren } from 'react'
import { ClientLocaleProvider } from '@shared/i18n/client-locale-provider'
import type { Locale } from '@shared/i18n/locale'
import { writeBrowserCookie } from '@shared/lib/write-browser-cookie'
import { LOCALE_COOKIE_NAME } from '@shared/storage/constants/site'
import { STORAGE_CATALOGS } from '@shared/storage/i18n/catalogs'

type StorageLocaleProviderProps = PropsWithChildren<{ initialLocale: Locale }>

const LOCALE_COOKIE_MAX_AGE_SECONDS = 365 * 24 * 60 * 60

const saveLocale = (locale: Locale) => writeBrowserCookie(LOCALE_COOKIE_NAME, locale, LOCALE_COOKIE_MAX_AGE_SECONDS)

export const StorageLocaleProvider: FC<StorageLocaleProviderProps> = ({ initialLocale, children }) => (
    <ClientLocaleProvider initialLocale={initialLocale} catalogs={STORAGE_CATALOGS} timeZone='UTC' onLocaleChange={saveLocale}>
        {children}
    </ClientLocaleProvider>
)
