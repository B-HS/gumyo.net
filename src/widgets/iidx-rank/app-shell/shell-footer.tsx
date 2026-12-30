'use client'

import { useLocale, useTranslations } from 'next-intl'
import { type FC, type ReactNode, Suspense } from 'react'
import { SidebarFooter } from '@features/app-shell/sidebar-footer'
import { useAppSidebar } from '@features/app-shell/use-app-sidebar'
import { LoginCell } from '@features/site-header/login-cell'
import { useSwitchLocale } from '@shared/i18n/use-switch-locale'
import { useThemeLabels } from '@shared/i18n/use-theme-labels'

type ShellFooterProps = { account: ReactNode }

export const ShellFooter: FC<ShellFooterProps> = ({ account }) => {
    const t = useTranslations()
    const themeLabels = useThemeLabels()
    const locale = useLocale()
    const { isCollapsed } = useAppSidebar()
    const { isPending, switchLocale } = useSwitchLocale()

    return (
        <SidebarFooter
            themeLabels={themeLabels}
            locale={{
                value: locale,
                label: t.raw('navigation.languageCurrent'),
                menuLabel: t('navigation.language'),
                isPending,
                onChange: switchLocale,
            }}
            account={
                <Suspense
                    fallback={
                        <LoginCell
                            isPending
                            variant='sidebar'
                            isCollapsed={isCollapsed}
                            label={t('navigation.signIn')}
                            pendingLabel={t('auth.loadingSession')}
                            onClick={() => undefined}
                        />
                    }>
                    {account}
                </Suspense>
            }
        />
    )
}
