'use client'

import { useQuery } from '@tanstack/react-query'
import { type FC, type PropsWithChildren, useState } from 'react'
import type { SessionUser } from '@entities/auth/session.schema'
import { sessionQueryOptions } from '@entities/auth/session.query'
import { AppShell } from '@features/app-shell/app-shell'
import { SidebarFooter } from '@features/app-shell/sidebar-footer'
import { SidebarNav } from '@features/app-shell/sidebar-nav'
import { ConsoleViewerContext } from '@features/gumyo/console-tabs/console-viewer-context'
import { KOREAN_THEME_LABELS } from '@shared/constants/korean-theme-labels'
import { SITES } from '@shared/constants/site'
import { CONSOLE_SECTIONS, type ConsoleSection, SIDEBAR_COOKIE_NAME } from '@shared/gumyo/constants/site'
import { findConsoleLocation, listVisibleMenus } from '@shared/gumyo/lib/console-location'
import { type ConsolePermissions, hasPermission } from '@shared/gumyo/lib/console-permission'
import { useSitePathname } from '@shared/hooks/use-site-pathname'
import { BrandLink } from '@shared/ui/brand-link'
import { ConsoleAccount } from '@widgets/gumyo/app-shell/console-account.client'
import { ConsoleCommandTrigger } from '@widgets/gumyo/app-shell/console-command-trigger.client'
import { ConsoleCommand } from '@widgets/gumyo/app-shell/console-command.client'
import { SHELL_LABELS } from '@widgets/gumyo/app-shell/console-shell-label.constant'
import { useSessionEnd } from '@widgets/gumyo/session-end/use-session-end'

type ConsoleShellProps = PropsWithChildren<{
    section: ConsoleSection
    user: SessionUser
    permissions: ConsolePermissions
    defaultCollapsed: boolean
}>

const COMMAND_KEY = 'K'

/**
 * Frame of `/admin` and `/manage`. Reading the session once in the browser renews its cookie, which the server cannot do.
 */
export const ConsoleShell: FC<ConsoleShellProps> = ({ section, user, permissions, defaultCollapsed, children }) => {
    const [isCommandOpen, setIsCommandOpen] = useState(false)

    const pathname = useSitePathname()
    const menus = listVisibleMenus(section, permissions)
    const currentMenu = findConsoleLocation(section, pathname)?.menu
    const activePath = menus.find(({ label }) => label === currentMenu?.label)?.href ?? pathname
    const { name: sectionName, rootPath } = CONSOLE_SECTIONS[section]

    useQuery(sessionQueryOptions())
    useSessionEnd(section)

    return (
        <ConsoleViewerContext value={{ section, permissions }}>
            <AppShell
                brand={<BrandLink variant='sidebar' name={SITES.gumyo.name} href={rootPath} />}
                nav={
                    <>
                        <ConsoleCommandTrigger shortcutKey={COMMAND_KEY} onOpen={() => setIsCommandOpen(true)} />
                        <SidebarNav
                            label={sectionName}
                            items={menus.map(({ label, href, Icon }) => ({ label, href, icon: <Icon /> }))}
                            activePath={activePath}
                        />
                    </>
                }
                footer={
                    <SidebarFooter
                        themeLabels={KOREAN_THEME_LABELS}
                        account={<ConsoleAccount section={section} user={user} canSwitchSection={hasPermission(permissions, 'dashboard:read')} />}
                    />
                }
                labels={SHELL_LABELS}
                cookieName={SIDEBAR_COOKIE_NAME}
                defaultCollapsed={defaultCollapsed}>
                {children}
            </AppShell>
            <ConsoleCommand menus={menus} shortcutKey={COMMAND_KEY} isOpen={isCommandOpen} onOpenChange={setIsCommandOpen} />
        </ConsoleViewerContext>
    )
}
