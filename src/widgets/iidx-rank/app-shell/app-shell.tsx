'use client'

import { useTranslations } from 'next-intl'
import { type FC, type PropsWithChildren, type ReactNode, useState } from 'react'
import { AppShell } from '@features/app-shell/app-shell'
import { SITES } from '@shared/constants/site'
import { Link } from '@shared/i18n/navigation'
import { SIDEBAR_COOKIE_NAME } from '@shared/iidx-rank/constants/site'
import { BrandLink } from '@shared/ui/brand-link'
import { PageScrollTools } from '@shared/ui/page-scroll-tools'
import { ShellFooter } from '@widgets/iidx-rank/app-shell/shell-footer'
import { ShellNav } from '@widgets/iidx-rank/app-shell/shell-nav'
import { ShellSidebarSlotContext } from '@widgets/iidx-rank/app-shell/shell-sidebar-slot-context'

type IidxAppShellProps = PropsWithChildren<{ account: ReactNode; defaultCollapsed: boolean }>

export const IidxAppShell: FC<IidxAppShellProps> = ({ account, defaultCollapsed, children }) => {
    const [sidebarSlot, setSidebarSlot] = useState<HTMLElement | null>(null)
    const t = useTranslations()

    return (
        <ShellSidebarSlotContext value={sidebarSlot}>
            <AppShell
                brand={<BrandLink variant='sidebar' name={SITES['iidx-rank'].name} linkComponent={Link} />}
                nav={<ShellNav slotRef={setSidebarSlot} />}
                footer={<ShellFooter account={account} />}
                labels={{
                    navigation: t('navigation.sidebar'),
                    description: t('navigation.sidebarDescription'),
                    open: t('navigation.openSidebar'),
                    close: t('ui.close'),
                    expand: t('navigation.toggleSidebar'),
                    collapse: t('navigation.toggleSidebar'),
                }}
                cookieName={SIDEBAR_COOKIE_NAME}
                defaultCollapsed={defaultCollapsed}>
                {children}
            </AppShell>
            <div className='md:hidden'>
                <PageScrollTools goToTopLabel={t('navigation.goToTop')} />
            </div>
        </ShellSidebarSlotContext>
    )
}
