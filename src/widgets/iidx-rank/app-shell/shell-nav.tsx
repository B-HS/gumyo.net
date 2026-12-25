'use client'

import { useTranslations } from 'next-intl'
import type { FC, Ref } from 'react'
import { SidebarNav } from '@features/app-shell/sidebar-nav'
import { useAppSidebar } from '@features/app-shell/use-app-sidebar'
import { Link, usePathname } from '@shared/i18n/navigation'
import { PRIVACY_PATHNAME } from '@shared/iidx-rank/constants/site'
import { SHELL_NAV_ITEMS } from '@widgets/iidx-rank/app-shell/shell-nav.constant'

type ShellNavProps = { slotRef: Ref<HTMLDivElement> }

export const ShellNav: FC<ShellNavProps> = ({ slotRef }) => {
    const t = useTranslations('navigation')
    const pathname = usePathname()
    const { isCollapsed } = useAppSidebar()

    const items = SHELL_NAV_ITEMS.map(({ labelKey, icon: Icon, ...item }) => ({ ...item, label: t(labelKey), icon: <Icon /> }))

    return (
        <>
            <SidebarNav label={t('primaryNav')} items={items} activePath={pathname} linkComponent={Link} />
            <div
                ref={slotRef}
                data-slot='shell-sidebar-slot'
                hidden={isCollapsed}
                className='min-w-0 shrink-0 border-y border-sidebar-border empty:hidden'
            />
            {isCollapsed ? null : (
                <Link
                    href={PRIVACY_PATHNAME}
                    className='mt-auto shrink-0 px-3.5 py-2 text-2xs text-muted-foreground outline-none hover:text-foreground hover:underline focus-visible:text-foreground focus-visible:underline'>
                    {t('privacy')}
                </Link>
            )}
        </>
    )
}
