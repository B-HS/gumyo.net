'use client'

import { useLocale, useTranslations } from 'next-intl'
import type { FC, PropsWithChildren } from 'react'
import { SITES } from '@shared/constants/site'
import { useSetLocale } from '@shared/i18n/use-set-locale'
import { useThemeLabels } from '@shared/i18n/use-theme-labels'
import { BrandLink } from '@shared/ui/brand-link'
import { LocaleDropdown } from '@shared/ui/locale-dropdown'
import { SiteHeader } from '@shared/ui/site-header'
import { ThemeButton } from '@shared/ui/theme-button'

/** Site header above a screen that shows no memos, such as the sign-in. */
export const PublicFrame: FC<PropsWithChildren> = ({ children }) => {
    const t = useTranslations()
    const themeLabels = useThemeLabels()
    const locale = useLocale()
    const setLocale = useSetLocale()

    return (
        <div className='flex min-h-dvh flex-col'>
            <SiteHeader
                brand={<BrandLink name={SITES.memo.name} />}
                end={
                    <>
                        <ThemeButton isWide labels={themeLabels} />
                        <LocaleDropdown isWide value={locale} label={t.raw('memo.languageLabel')} menuLabel={t('ui.language')} onChange={setLocale} />
                    </>
                }
            />
            <main className='flex flex-1 flex-col'>{children}</main>
        </div>
    )
}
