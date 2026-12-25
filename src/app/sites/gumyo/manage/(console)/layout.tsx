import { cookies } from 'next/headers'
import type { FC, PropsWithChildren } from 'react'
import { requireConsoleViewer } from '@entities/gumyo/console-viewer/console-viewer.server'
import { SIDEBAR_COOKIE_NAME } from '@shared/gumyo/constants/site'
import { isSidebarCollapsed } from '@shared/lib/sidebar-state-cookie'
import { ConsoleShell } from '@widgets/gumyo/app-shell/console-shell.client'

const ManageConsoleLayout: FC<PropsWithChildren> = async ({ children }) => {
    const { user, permissions } = await requireConsoleViewer({ section: 'manage' })
    const cookieStore = await cookies()

    return (
        <ConsoleShell
            section='manage'
            user={user}
            permissions={permissions}
            defaultCollapsed={isSidebarCollapsed(cookieStore.get(SIDEBAR_COOKIE_NAME)?.value)}>
            {children}
        </ConsoleShell>
    )
}

export default ManageConsoleLayout
