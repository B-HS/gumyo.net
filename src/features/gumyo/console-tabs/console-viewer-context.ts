'use client'

import { createContext, useContext } from 'react'
import { useSitePathname } from '@shared/hooks/use-site-pathname'
import type { ConsoleSection } from '@shared/gumyo/constants/site'
import { findConsoleLocation, listVisibleMenus } from '@shared/gumyo/lib/console-location'
import type { ConsolePermissions } from '@shared/gumyo/lib/console-permission'

type ConsoleViewerValue = { section: ConsoleSection; permissions: ConsolePermissions }

export const ConsoleViewerContext = createContext<ConsoleViewerValue | null>(null)

/**
 * Tab of the current address and the visible tabs of its menu. `null` outside `ConsoleShell` and on an address that belongs to no tab.
 */
export const useConsoleTabs = () => {
    const viewer = useContext(ConsoleViewerContext)
    const pathname = useSitePathname()

    const location = viewer === null ? null : findConsoleLocation(viewer.section, pathname)
    if (viewer === null || location === null) return null

    const visibleMenu = listVisibleMenus(viewer.section, viewer.permissions).find(({ label }) => label === location.menu.label)
    return { menuLabel: location.menu.label, tab: location.tab, tabs: visibleMenu?.tabs ?? [], isTabRoot: location.tab.href === pathname }
}
