'use client'

import { useLocale, useTranslations } from 'next-intl'
import type { FC, MouseEventHandler, ReactNode } from 'react'
import { SITES } from '@shared/constants/site'
import type { Locale } from '@shared/i18n/locale'
import { useSetLocale } from '@shared/i18n/use-set-locale'
import { getLocalizedPath } from '@shared/lib/seo/localized-url'
import { REPOSITORY_URL, SITE_SHORT_NAME } from '@shared/scan-cropper/constants/site'
import { getLocaleSwitchPath } from '@shared/scan-cropper/lib/get-locale-switch-path'
import { BarIconButton } from '@shared/ui/bar-icon-button'
import { BrandLink } from '@shared/ui/brand-link'
import { GithubIcon } from '@shared/ui/github-icon'
import { LocaleDropdown } from '@shared/ui/locale-dropdown'
import { SiteHeader } from '@shared/ui/site-header'

export type ScanCropperHeaderProps = {
    action?: ReactNode
    onBrandClick?: MouseEventHandler<HTMLAnchorElement>
    onLocaleChange?: (locale: Locale) => void
}

export const ScanCropperHeader: FC<ScanCropperHeaderProps> = ({ action, onBrandClick, onLocaleChange }) => {
    const t = useTranslations()
    const locale = useLocale()
    const setLocale = useSetLocale()

    const moveToLocale = (nextLocale: Locale) => {
        const { pathname, search, hash } = window.location
        setLocale(nextLocale)
        window.location.assign(`${getLocaleSwitchPath(pathname, locale, nextLocale)}${search}${hash}`)
    }

    return (
        <SiteHeader
            brand={
                <BrandLink
                    name={SITES['scan-cropper'].name}
                    shortName={SITE_SHORT_NAME}
                    href={getLocalizedPath('scan-cropper', '/', locale)}
                    linkComponent='a'
                    onClick={onBrandClick}
                />
            }
            end={
                <>
                    {action}
                    <BarIconButton
                        label={t('header.repository')}
                        href={REPOSITORY_URL}
                        linkComponent='a'
                        target='_blank'
                        rel='noopener noreferrer'
                        isWide>
                        <GithubIcon aria-hidden='true' />
                    </BarIconButton>
                    <LocaleDropdown
                        value={locale}
                        label={t.raw('language.current')}
                        menuLabel={t('ui.language')}
                        onChange={onLocaleChange ?? moveToLocale}
                        isWide
                    />
                </>
            }
        />
    )
}
