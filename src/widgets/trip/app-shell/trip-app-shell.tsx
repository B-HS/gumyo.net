'use client'

import { useLocale, useTranslations } from 'next-intl'
import type { FC, PropsWithChildren } from 'react'
import { useReloadOnViewerChange } from '@entities/auth/use-reload-on-viewer-change'
import { AppShell } from '@features/app-shell/app-shell'
import { SidebarFooter } from '@features/app-shell/sidebar-footer'
import { SidebarNav } from '@features/app-shell/sidebar-nav'
import { FavoriteNav } from '@features/trip/favorite-nav/favorite-nav'
import { SITES } from '@shared/constants/site'
import { Link, usePathname } from '@shared/i18n/navigation'
import { useSwitchLocale } from '@shared/i18n/use-switch-locale'
import { HOME_PATH } from '@shared/trip/constants/route'
import { SIDEBAR_COOKIE_NAME } from '@shared/trip/constants/site'
import { BrandLink } from '@shared/ui/brand-link'
import { PageScrollTools } from '@shared/ui/page-scroll-tools'
import { TripAccountMenu, type TripAccountUser } from '@widgets/trip/app-shell/trip-account-menu'
import { TRIP_NAV_ITEMS } from '@widgets/trip/app-shell/trip-nav.constant'

export type TripAppShellProps = PropsWithChildren<{ user: TripAccountUser & { id: string }; isAiEnabled: boolean; defaultCollapsed: boolean }>

/**
 * Frame of the signed-in screens. It reads the session from the browser, because only that request can extend the session cookie, and loads the page again when somebody else has signed in.
 */
export const TripAppShell: FC<TripAppShellProps> = ({ user, isAiEnabled, defaultCollapsed, children }) => {
    const t = useTranslations()
    const locale = useLocale()
    const pathname = usePathname()

    const navItems = TRIP_NAV_ITEMS.map(({ labelKey, icon: Icon, ...item }) => ({
        ...item,
        label: t(labelKey),
        icon: <Icon />,
        children: 'children' in item ? item.children.map((child) => ({ ...child, label: t(child.labelKey) })) : undefined,
    }))

    const { isPending: isSwitchingLocale, switchLocale } = useSwitchLocale()
    useReloadOnViewerChange(user.id)

    return (
        <>
            <AppShell
                brand={<BrandLink variant='sidebar' name={SITES.trip.name} href={HOME_PATH} linkComponent={Link} />}
                nav={
                    <SidebarNav label={t('common.nav.mainMenu')} items={navItems} activePath={pathname} linkComponent={Link}>
                        <FavoriteNav userId={user.id} activePath={pathname} />
                    </SidebarNav>
                }
                footer={
                    <SidebarFooter
                        themeLabels={{
                            system: t('ui.themeSystem'),
                            light: t('ui.themeLight'),
                            dark: t('ui.themeDark'),
                            action: t.raw('ui.themeAction'),
                        }}
                        locale={{
                            value: locale,
                            label: t.raw('common.localeAction'),
                            menuLabel: t('common.localeSwitcher.menuAria'),
                            isPending: isSwitchingLocale,
                            onChange: switchLocale,
                        }}
                        account={<TripAccountMenu user={user} isAiEnabled={isAiEnabled} />}
                    />
                }
                labels={{
                    navigation: t('common.nav.navigationMenu'),
                    description: t('common.nav.navigationMenuDescription'),
                    open: t('common.nav.openNav'),
                    close: t('ui.close'),
                    expand: t('common.nav.expandSidebar'),
                    collapse: t('common.nav.collapseSidebar'),
                }}
                cookieName={SIDEBAR_COOKIE_NAME}
                defaultCollapsed={defaultCollapsed}>
                {children}
            </AppShell>
            <div className='md:hidden'>
                <PageScrollTools hasGoToTop={false} goToTopLabel={t('ui.goToTop')} />
            </div>
        </>
    )
}
