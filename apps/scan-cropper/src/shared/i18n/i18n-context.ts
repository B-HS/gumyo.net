'use client'

import { createContext } from 'react'
import type { Locale } from '@shared/i18n/locale'
import type { Translator } from '@shared/i18n/translator'

export type I18nContextValue = {
    locale: Locale
    setLocale: (locale: Locale) => void
    t: Translator
}

export const I18nContext = createContext<I18nContextValue | null>(null)
