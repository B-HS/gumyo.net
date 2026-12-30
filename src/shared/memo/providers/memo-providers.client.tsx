'use client'

import type { FC, PropsWithChildren } from 'react'
import { ClientLocaleProvider } from '@shared/i18n/client-locale-provider'
import type { Locale } from '@shared/i18n/locale'
import { saveLocaleCookie } from '@shared/i18n/save-locale-cookie'
import { LOCALE_COOKIE_NAME } from '@shared/memo/constants/site'
import { MEMO_CATALOGS } from '@shared/memo/i18n/catalogs'
import { MemoSiteProviders } from '@shared/memo/providers/memo-site-providers.client'

type MemoProvidersProps = PropsWithChildren<{ initialLocale: Locale; nonce?: string }>

const saveLocale = (locale: Locale) => saveLocaleCookie(LOCALE_COOKIE_NAME, locale)

export const MemoProviders: FC<MemoProvidersProps> = ({ initialLocale, nonce, children }) => (
    <ClientLocaleProvider initialLocale={initialLocale} catalogs={MEMO_CATALOGS} timeZone='UTC' onLocaleChange={saveLocale}>
        <MemoSiteProviders nonce={nonce}>{children}</MemoSiteProviders>
    </ClientLocaleProvider>
)
