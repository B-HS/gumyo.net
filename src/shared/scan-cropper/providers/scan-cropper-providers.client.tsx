'use client'

import { hasLocale } from 'next-intl'
import { type FC, useEffect } from 'react'
import { SITES } from '@shared/constants/site'
import { readStoredValue, writeStoredValue } from '@shared/hooks/use-stored-value'
import { ClientLocaleProvider } from '@shared/i18n/client-locale-provider'
import { type Locale, LOCALES } from '@shared/i18n/locale'
import { getLocalizedPath } from '@shared/lib/seo/localized-url'
import type { SiteProvidersProps } from '@shared/providers/site-providers.client'
import { LOCALE_STORAGE_KEY } from '@shared/scan-cropper/constants/locale'
import { SCAN_CROPPER_CATALOGS } from '@shared/scan-cropper/i18n/catalogs'
import { TranslatedSiteProviders } from '@shared/scan-cropper/providers/translated-site-providers.client'

type ScanCropperProvidersProps = Pick<SiteProvidersProps, 'theme' | 'children'> & { initialLocale: Locale }

const TIME_ZONE = 'UTC'
const { defaultLocale: DEFAULT_LOCALE } = SITES['scan-cropper']

const handleLocaleChange = (locale: Locale) => {
    writeStoredValue(LOCALE_STORAGE_KEY, locale)
}

export const ScanCropperProviders: FC<ScanCropperProvidersProps> = ({ theme, initialLocale, children }) => {
    useEffect(() => {
        if (initialLocale !== DEFAULT_LOCALE) return

        const storedLocale = readStoredValue(LOCALE_STORAGE_KEY)
        if (!hasLocale(LOCALES, storedLocale) || storedLocale === DEFAULT_LOCALE) return

        const { pathname, search, hash } = window.location
        window.location.replace(`${getLocalizedPath('scan-cropper', pathname, storedLocale)}${search}${hash}`)
    }, [initialLocale])

    return (
        <ClientLocaleProvider initialLocale={initialLocale} catalogs={SCAN_CROPPER_CATALOGS} timeZone={TIME_ZONE} onLocaleChange={handleLocaleChange}>
            <TranslatedSiteProviders theme={theme}>{children}</TranslatedSiteProviders>
        </ClientLocaleProvider>
    )
}
