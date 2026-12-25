'use client'

import { createContext, useContext } from 'react'

export type AppShellLabels = Record<'navigation' | 'description' | 'open' | 'close' | 'expand' | 'collapse', string>

type AppSidebarValue = {
    isCollapsed: boolean
    labels: AppShellLabels
    openMobile: () => void
    closeMobile: () => void
}

export const AppSidebarContext = createContext<AppSidebarValue | null>(null)

/**
 * Sidebar state of the surrounding `AppShell`. `isCollapsed` is always `false` on mobile, where the menu opens in a sheet.
 */
export const useAppSidebar = () => {
    const sidebar = useContext(AppSidebarContext)
    if (sidebar === null) throw new Error('useAppSidebar must be used inside AppShell')

    return sidebar
}
