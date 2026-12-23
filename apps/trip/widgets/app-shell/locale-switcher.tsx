'use client'

import { ChevronDownIcon, LanguagesIcon } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import type { FC } from 'react'
import { usePathname, useRouter } from '@/i18n/navigation'
import { routing, type AppLocale } from '@/i18n/routing'
import { CellButton } from '@/shared/ui/cell-button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@sharpening/core/components/dropdown-menu'

const LOCALE_MENU_CONTENT_CLASS = 'min-w-32'

export const LocaleSwitcher: FC = () => {
    const t = useTranslations('common.localeSwitcher')
    const locale = useLocale()
    const pathname = usePathname()
    const router = useRouter()

    const switchLocale = (next: AppLocale) => {
        router.replace(pathname, { locale: next })
    }

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <CellButton className='max-sm:w-11 max-sm:px-0' aria-label={t('menuAria')}>
                    <LanguagesIcon aria-hidden />
                    <span className='max-sm:hidden'>{t(`names.${locale}`)}</span>
                    <ChevronDownIcon className='max-sm:hidden!' aria-hidden />
                </CellButton>
            </DropdownMenuTrigger>
            <DropdownMenuContent className={LOCALE_MENU_CONTENT_CLASS}>
                {routing.locales.map((item) => (
                    <DropdownMenuItem key={item} onSelect={() => switchLocale(item)}>
                        {t(`names.${item}`)}
                    </DropdownMenuItem>
                ))}
            </DropdownMenuContent>
        </DropdownMenu>
    )
}
