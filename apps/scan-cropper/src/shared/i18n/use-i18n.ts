'use client'

import { useContext } from 'react'
import { I18nContext } from '@shared/i18n/i18n-context'

export const useI18n = () => {
    const value = useContext(I18nContext)

    if (!value) {
        throw new Error('useI18n must be used within I18nProvider')
    }

    return value
}
