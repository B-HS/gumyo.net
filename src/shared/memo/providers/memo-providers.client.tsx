'use client'

import type { FC, PropsWithChildren } from 'react'
import { ClientLocaleProvider } from '@shared/i18n/client-locale-provider'
import type { Locale } from '@shared/i18n/locale'
import { writeBrowserCookie } from '@shared/lib/write-browser-cookie'
import { LOCALE_COOKIE_NAME } from '@shared/memo/constants/site'
import { MEMO_CATALOGS } from '@shared/memo/i18n/catalogs'
import { MemoSiteProviders } from '@shared/memo/providers/memo-site-providers.client'

type MemoProvidersProps = PropsWithChildren<{ initialLocale: Locale; nonce?: string }>

const LOCALE_COOKIE_MAX_AGE_SECONDS = 365 * 24 * 60 * 60

const saveLocale = (locale: Locale) => writeBrowserCookie(LOCALE_COOKIE_NAME, locale, LOCALE_COOKIE_MAX_AGE_SECONDS)

export const MemoProviders: FC<MemoProvidersProps> = ({ initialLocale, nonce, children }) => (
    <ClientLocaleProvider initialLocale={initialLocale} catalogs={MEMO_CATALOGS} timeZone='UTC' onLocaleChange={saveLocale}>
        <MemoSiteProviders nonce={nonce}>{children}</MemoSiteProviders>
    </ClientLocaleProvider>
)
