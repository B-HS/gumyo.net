'use client'

import { Download } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import type { FC } from 'react'
import { OWNER } from '@shared/constants/site'
import { OWNER_GITHUB_URL, PORTFOLIO_LOCALES } from '@shared/portfolio/constants/site'
import { Link } from '@shared/portfolio/i18n/navigation'
import { BarButton } from '@shared/ui/bar-button'
import { BarIconButton } from '@shared/ui/bar-icon-button'
import { BarLink } from '@shared/ui/bar-link'
import { BrandLink } from '@shared/ui/brand-link'
import { GithubIcon } from '@shared/ui/github-icon'
import { SiteHeader } from '@shared/ui/site-header'
import { ThemeButton } from '@shared/ui/theme-button'

export const PortfolioSiteHeader: FC = () => {
    const t = useTranslations()
    const currentLocale = useLocale()

    return (
        <SiteHeader
            brand={
                <BrandLink
                    name={`${OWNER.name} · ${t('site.ownerName')}`}
                    shortName={OWNER.name}
                    linkComponent={Link}
                    className='normal-case md:w-auto md:min-w-rail'
                />
            }
            end={
                <nav aria-label={t('header.navigation')} className='flex items-stretch'>
                    {PORTFOLIO_LOCALES.map((locale) => (
                        <BarLink
                            key={locale}
                            isActive={locale === currentLocale}
                            className='min-w-10 border-s border-border font-mono uppercase sm:min-w-11'>
                            <Link href='/' locale={locale} hrefLang={locale}>
                                {locale}
                            </Link>
                        </BarLink>
                    ))}
                    <BarButton
                        isCollapsible
                        label={t('header.github')}
                        className='uppercase'
                        icon={<GithubIcon />}
                        href={OWNER_GITHUB_URL}
                        linkComponent='a'
                        target='_blank'
                        rel='noopener noreferrer'
                    />
                    <ThemeButton
                        isWide
                        labels={{
                            system: t('ui.themeSystem'),
                            light: t('ui.themeLight'),
                            dark: t('ui.themeDark'),
                            action: t.raw('ui.themeAction'),
                        }}
                    />
                    <BarIconButton isWide label={t('header.exportPdf')} href='/print' linkComponent={Link} target='_blank' rel='noopener noreferrer'>
                        <Download aria-hidden='true' />
                    </BarIconButton>
                </nav>
            }
        />
    )
}
