'use client'

import type { FC } from 'react'
import { GlobeIcon } from '@phosphor-icons/react'
import { Button } from '@sharpening/core/components/button'
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuRadioGroup,
    DropdownMenuRadioItem,
    DropdownMenuTrigger,
} from '@sharpening/core/components/dropdown-menu'
import { LOCALE_HTML_LANG, LOCALE_LABELS } from '@shared/constant/locale'
import { SUPPORTED_LOCALES, isValidLocale } from '@shared/i18n'
import { useT } from '@shared/provider/i18n-provider'

type LocaleDropdownProps = {
    className?: string
}

const LocaleDropdown: FC<LocaleDropdownProps> = ({ className }) => {
    const { t, locale, setLocale } = useT()

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button type='button' variant='ghost' size='bar-icon' aria-label={t.language} className={className}>
                    <GlobeIcon aria-hidden='true' />
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align='end'>
                <DropdownMenuRadioGroup value={locale} onValueChange={(value) => isValidLocale(value) && setLocale(value)}>
                    {SUPPORTED_LOCALES.map((option) => (
                        <DropdownMenuRadioItem key={option} value={option} lang={LOCALE_HTML_LANG[option]}>
                            {LOCALE_LABELS[option]}
                        </DropdownMenuRadioItem>
                    ))}
                </DropdownMenuRadioGroup>
            </DropdownMenuContent>
        </DropdownMenu>
    )
}

export { LocaleDropdown }
