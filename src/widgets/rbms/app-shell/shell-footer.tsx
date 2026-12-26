'use client'

import { useLocale, useTranslations } from 'next-intl'
import type { FC } from 'react'
import { SidebarFooter } from '@features/app-shell/sidebar-footer'
import { useSwitchLocale } from '@shared/i18n/use-switch-locale'
import { AccountControl } from '@widgets/rbms/app-shell/account-control'

export const ShellFooter: FC = () => {
    const t = useTranslations()
    const locale = useLocale()
    const { isPending, switchLocale } = useSwitchLocale()

    return (
        <SidebarFooter
            themeLabels={{
                system: t('ui.themeSystem'),
                light: t('ui.themeLight'),
                dark: t('ui.themeDark'),
                action: t.raw('ui.themeAction'),
            }}
            locale={{
                value: locale,
                label: t.raw('common.shell.languageCurrent'),
                menuLabel: t('ui.language'),
                isPending,
                onChange: switchLocale,
            }}
            account={<AccountControl />}
        />
    )
}
