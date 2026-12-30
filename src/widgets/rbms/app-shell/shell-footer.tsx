'use client'

import { useLocale, useTranslations } from 'next-intl'
import type { FC } from 'react'
import { SidebarFooter } from '@features/app-shell/sidebar-footer'
import { useSwitchLocale } from '@shared/i18n/use-switch-locale'
import { useThemeLabels } from '@shared/i18n/use-theme-labels'
import { AccountControl } from '@widgets/rbms/app-shell/account-control'

export const ShellFooter: FC = () => {
    const t = useTranslations()
    const themeLabels = useThemeLabels()
    const locale = useLocale()
    const { isPending, switchLocale } = useSwitchLocale()

    return (
        <SidebarFooter
            themeLabels={themeLabels}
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
