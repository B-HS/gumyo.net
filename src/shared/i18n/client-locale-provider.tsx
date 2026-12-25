'use client'

import { type AbstractIntlMessages, NextIntlClientProvider } from 'next-intl'
import { type FC, type PropsWithChildren, useEffect, useState } from 'react'
import type { Locale } from '@shared/i18n/locale'
import { SetLocaleContext } from '@shared/i18n/use-set-locale'

type ClientLocaleProviderProps = PropsWithChildren<{
    initialLocale: Locale
    catalogs: Record<Locale, AbstractIntlMessages>
    timeZone: string
    onLocaleChange: (locale: Locale) => void
}>

export const ClientLocaleProvider: FC<ClientLocaleProviderProps> = ({ initialLocale, catalogs, timeZone, onLocaleChange, children }) => {
    const [locale, setLocale] = useState(initialLocale)

    const handleLocaleChange = (nextLocale: Locale) => {
        setLocale(nextLocale)
        onLocaleChange(nextLocale)
    }

    useEffect(() => {
        document.documentElement.lang = locale
    }, [locale])

    return (
        <SetLocaleContext value={handleLocaleChange}>
            <NextIntlClientProvider locale={locale} messages={catalogs[locale]} timeZone={timeZone}>
                {children}
            </NextIntlClientProvider>
        </SetLocaleContext>
    )
}
