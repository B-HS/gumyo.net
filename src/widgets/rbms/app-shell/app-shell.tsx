'use client'

import { useTranslations } from 'next-intl'
import { type FC, type PropsWithChildren, useState } from 'react'
import { AppShell } from '@features/app-shell/app-shell'
import { ShellSidebarSlotContext } from '@features/app-shell/shell-sidebar-slot-context'
import { SignedUpNotice } from '@features/rbms/auth/signed-up-notice'
import { SITES } from '@shared/constants/site'
import { Link } from '@shared/i18n/navigation'
import { RBMS_SIDEBAR_COOKIE_NAME } from '@shared/rbms/constants/site'
import { BrandLink } from '@shared/ui/brand-link'
import { PageScrollTools } from '@shared/ui/page-scroll-tools'
import { ShellFooter } from '@widgets/rbms/app-shell/shell-footer'
import { ShellNav } from '@widgets/rbms/app-shell/shell-nav'

type RbmsAppShellProps = PropsWithChildren<{ defaultCollapsed: boolean }>

export const RbmsAppShell: FC<RbmsAppShellProps> = ({ defaultCollapsed, children }) => {
    const [sidebarSlot, setSidebarSlot] = useState<HTMLElement | null>(null)

    const t = useTranslations()

    return (
        <ShellSidebarSlotContext value={sidebarSlot}>
            <SignedUpNotice />
            <AppShell
                brand={<BrandLink variant='sidebar' name={SITES.rbms.name} linkComponent={Link} />}
                nav={<ShellNav slotRef={setSidebarSlot} />}
                footer={<ShellFooter />}
                labels={{
                    navigation: t('common.shell.sidebar'),
                    description: t('common.shell.sidebarDescription'),
                    open: t('common.shell.openMenu'),
                    close: t('ui.close'),
                    expand: t('common.shell.toggleSidebar'),
                    collapse: t('common.shell.toggleSidebar'),
                }}
                cookieName={RBMS_SIDEBAR_COOKIE_NAME}
                defaultCollapsed={defaultCollapsed}>
                {children}
            </AppShell>
            <div className='md:hidden'>
                <PageScrollTools goToTopLabel={t('ui.goToTop')} />
            </div>
        </ShellSidebarSlotContext>
    )
}
