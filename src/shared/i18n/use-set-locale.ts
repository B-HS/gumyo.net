'use client'

import { createContext, use } from 'react'
import type { Locale } from '@shared/i18n/locale'

export const SetLocaleContext = createContext<((locale: Locale) => void) | null>(null)

export const useSetLocale = () => {
    const setLocale = use(SetLocaleContext)
    if (setLocale === null) throw new Error('useSetLocale 은 ClientLocaleProvider 안에서만 쓴다')
    return setLocale
}
