'use client'

import type { FC } from 'react'
import { LOCALES, LOCALE_LABEL, LOCALE_NAME, type Locale } from '@shared/i18n/locale'
import { useI18n } from '@shared/i18n/use-i18n'
import { cn } from '@shared/lib/utils'

type LanguageSwitcherProps = {
    onLocaleChange?: (locale: Locale) => void
}

export const LanguageSwitcher: FC<LanguageSwitcherProps> = ({ onLocaleChange }) => {
    const { locale, setLocale, t } = useI18n()

    return (
        <div role='group' aria-label={t('language.label')} className='flex items-center'>
            {LOCALES.map((value) => (
                <button
                    key={value}
                    type='button'
                    aria-label={LOCALE_NAME[value]}
                    aria-pressed={value === locale}
                    onClick={() => (onLocaleChange ? onLocaleChange(value) : setLocale(value))}
                    className={cn(
                        'px-1.5 py-1 text-[10px] font-medium tracking-[0.14em] uppercase transition-colors',
                        value === locale
                            ? 'text-foreground underline decoration-scan decoration-2 underline-offset-4'
                            : 'text-muted-foreground hover:text-foreground',
                    )}>
                    {LOCALE_LABEL[value]}
                </button>
            ))}
        </div>
    )
}
