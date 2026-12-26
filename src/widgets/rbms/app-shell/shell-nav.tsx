'use client'

import { useTranslations } from 'next-intl'
import type { FC, Ref } from 'react'
import { SidebarNav } from '@features/app-shell/sidebar-nav'
import { useAppSidebar } from '@features/app-shell/use-app-sidebar'
import { Link, usePathname } from '@shared/i18n/navigation'
import { SHELL_NAV_ITEMS } from '@widgets/rbms/app-shell/shell-nav.constant'

type ShellNavProps = { slotRef: Ref<HTMLDivElement> }

export const ShellNav: FC<ShellNavProps> = ({ slotRef }) => {
    const t = useTranslations('common')
    const pathname = usePathname()
    const { isCollapsed } = useAppSidebar()

    const items = SHELL_NAV_ITEMS.map(({ labelKey, icon: Icon, ...item }) => ({ ...item, label: t(`nav.${labelKey}`), icon: <Icon /> }))

    return (
        <>
            <SidebarNav label={t('shell.mainNav')} items={items} activePath={pathname} linkComponent={Link} />
            <div
                ref={slotRef}
                data-slot='shell-sidebar-slot'
                hidden={isCollapsed}
                className='min-w-0 shrink-0 border-y border-sidebar-border empty:hidden'
            />
        </>
    )
}
