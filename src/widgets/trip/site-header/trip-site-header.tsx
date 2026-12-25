'use client'

import { useLocale, useTranslations } from 'next-intl'
import { useSearchParams } from 'next/navigation'
import type { FC } from 'react'
import { useViewer } from '@entities/auth/session.query'
import { LoginCell } from '@features/site-header/login-cell'
import { SiteNav } from '@features/site-header/site-nav.client'
import { SITES } from '@shared/constants/site'
import { getPathname, Link, usePathname } from '@shared/i18n/navigation'
import { useSwitchLocale } from '@shared/i18n/use-switch-locale'
import { createLoginHref } from '@shared/lib/login-path'
import { mergeSearch } from '@shared/lib/search-params'
import { DEFAULT_BOARDS } from '@shared/trip/constants/community'
import { BOARDS_PATH, EXPLORE_PATH, HOME_PATH, LOGIN_PATH, SIGNUP_PATH, VERIFY_EMAIL_PATH } from '@shared/trip/constants/route'
import { BarButton } from '@shared/ui/bar-button'
import { BrandLink } from '@shared/ui/brand-link'
import { LocaleDropdown } from '@shared/ui/locale-dropdown'
import { SiteHeader } from '@shared/ui/site-header'
import { ThemeButton } from '@shared/ui/theme-button'
import { TripAccountMenu } from '@widgets/trip/app-shell/trip-account-menu'

const AUTH_PATHS: readonly string[] = [LOGIN_PATH, SIGNUP_PATH, VERIFY_EMAIL_PATH]

export const TripSiteHeader: FC = () => {
    const t = useTranslations()
    const locale = useLocale()
    const pathname = usePathname()
    const searchParams = useSearchParams()

    const navItems = [
        { href: EXPLORE_PATH, label: t('common.nav.explore'), shouldMatchPrefix: true },
        {
            href: BOARDS_PATH,
            label: t('common.nav.boards'),
            children: [
                { href: BOARDS_PATH, label: t('common.nav.boardsAll') },
                ...DEFAULT_BOARDS.map(({ key }) => ({
                    href: `${BOARDS_PATH}/${key}`,
                    label: t(`community.boards.${key}.name`),
                    shouldMatchPrefix: true,
                })),
            ],
        },
    ]
    const currentPath = `${getPathname({ href: pathname, locale })}${mergeSearch(searchParams.toString(), {})}`
    const loginHref = AUTH_PATHS.includes(pathname)
        ? LOGIN_PATH
        : createLoginHref(currentPath, { loginPath: LOGIN_PATH, homePath: getPathname({ href: HOME_PATH, locale }) })
    const isSignupPage = pathname === SIGNUP_PATH

    const { status, user } = useViewer()
    const { isPending: isSwitchingLocale, switchLocale } = useSwitchLocale()

    return (
        <SiteHeader
            brand={<BrandLink name={SITES.trip.name} href={HOME_PATH} linkComponent={Link} />}
            end={
                <>
                    {status === 'guest' ? (
                        <BarButton
                            label={t('common.actions.start')}
                            href={SIGNUP_PATH}
                            linkComponent={Link}
                            isActive={isSignupPage}
                            aria-current={isSignupPage ? 'page' : undefined}
                            className='max-sm:hidden'
                        />
                    ) : null}
                    <ThemeButton
                        isWide
                        labels={{
                            system: t('ui.themeSystem'),
                            light: t('ui.themeLight'),
                            dark: t('ui.themeDark'),
                            action: t.raw('ui.themeAction'),
                        }}
                    />
                    <LocaleDropdown
                        isWide
                        value={locale}
                        label={t.raw('common.localeAction')}
                        menuLabel={t('common.localeSwitcher.menuAria')}
                        isPending={isSwitchingLocale}
                        onChange={switchLocale}
                    />
                    {user ? (
                        <TripAccountMenu user={user} />
                    ) : (
                        <LoginCell
                            label={t('common.actions.login')}
                            href={loginHref}
                            linkComponent={Link}
                            isPending={status === 'pending'}
                            isCurrent={pathname === LOGIN_PATH}
                        />
                    )}
                </>
            }>
            <SiteNav label={t('common.nav.mainMenu')} items={navItems} activePath={pathname} linkComponent={Link} />
        </SiteHeader>
    )
}
