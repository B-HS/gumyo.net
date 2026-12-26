import { cookies } from 'next/headers'
import type { FC, PropsWithChildren } from 'react'
import { isSidebarCollapsed } from '@shared/lib/sidebar-state-cookie'
import { RBMS_SIDEBAR_COOKIE_NAME } from '@shared/rbms/constants/site'
import { RbmsAppShell } from '@widgets/rbms/app-shell/app-shell'

const ShellLayout: FC<PropsWithChildren> = async ({ children }) => {
    const cookieStore = await cookies()

    return <RbmsAppShell defaultCollapsed={isSidebarCollapsed(cookieStore.get(RBMS_SIDEBAR_COOKIE_NAME)?.value)}>{children}</RbmsAppShell>
}

export default ShellLayout
