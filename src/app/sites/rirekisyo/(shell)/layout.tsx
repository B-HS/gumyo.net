import { cookies } from 'next/headers'
import type { FC } from 'react'
import { requireHubUser } from '@entities/auth/require-viewer.server'
import { ViewerChangeReload } from '@features/auth/viewer-change-reload'
import { isSidebarCollapsed } from '@shared/lib/sidebar-state-cookie'
import { SIDEBAR_COOKIE_NAME } from '@shared/rirekisyo/constants/sidebar'
import { DocumentShell } from '@widgets/rirekisyo/app-shell/document-shell.client'

const HOME_PATH = '/'

const ShellLayout: FC<LayoutProps<'/sites/rirekisyo'>> = async ({ children }) => {
    const [{ id: userId }, cookieStore] = await Promise.all([requireHubUser({ nextPath: HOME_PATH }), cookies()])

    return (
        <DocumentShell defaultCollapsed={isSidebarCollapsed(cookieStore.get(SIDEBAR_COOKIE_NAME)?.value)}>
            <ViewerChangeReload userId={userId} />
            {children}
        </DocumentShell>
    )
}

export default ShellLayout
