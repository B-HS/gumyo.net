'use client'

import { useEffect, useState, type FC, type PropsWithChildren } from 'react'
import { I18nContext } from '@shared/i18n/i18n-context'
import { DEFAULT_LOCALE, isLocale, LOCALE_PATH, LOCALE_STORAGE_KEY, type Locale } from '@shared/i18n/locale'
import { MESSAGES } from '@shared/i18n/messages'
import type { TranslationKey } from '@shared/i18n/messages/en'
import { translate, type TranslationParams } from '@shared/i18n/translator'

type I18nProviderProps = PropsWithChildren<{
    initialLocale?: Locale
}>

const readStoredLocale = (): Locale | null => {
    try {
        const value = window.localStorage.getItem(LOCALE_STORAGE_KEY)
        return isLocale(value) ? value : null
    } catch {
        return null
    }
}

const writeStoredLocale = (locale: Locale) => {
    try {
        window.localStorage.setItem(LOCALE_STORAGE_KEY, locale)
    } catch {
        return
    }
}

export const I18nProvider: FC<I18nProviderProps> = ({ children, initialLocale = DEFAULT_LOCALE }) => {
    const [locale, setLocaleState] = useState<Locale>(initialLocale)

    useEffect(() => {
        if (initialLocale !== DEFAULT_LOCALE) {
            return
        }

        const stored = readStoredLocale()

        if (stored && stored !== DEFAULT_LOCALE) {
            window.location.replace(LOCALE_PATH[stored])
        }
    }, [initialLocale])

    useEffect(() => {
        document.documentElement.lang = locale
    }, [locale])

    const setLocale = (nextLocale: Locale) => {
        setLocaleState(nextLocale)
        writeStoredLocale(nextLocale)
    }

    const t = (key: TranslationKey, params?: TranslationParams) => translate(MESSAGES[locale], key, params)

    return <I18nContext.Provider value={{ locale, setLocale, t }}>{children}</I18nContext.Provider>
}
