'use client'

import { useStoredValue, writeStoredValue } from '@shared/hooks/use-stored-value'

const SIDEBAR_COLLAPSED_STORAGE_KEY = 'mail-sidebar-collapsed'
const COLLAPSED_STORAGE_VALUE = 'true'

const setIsCollapsed = (isCollapsed: boolean) => writeStoredValue(SIDEBAR_COLLAPSED_STORAGE_KEY, String(isCollapsed))

/** Reads whether the sidebar is collapsed in this browser. The server and the first render show it expanded. */
export const useSidebarCollapsed = () => {
    const isCollapsed = useStoredValue(SIDEBAR_COLLAPSED_STORAGE_KEY) === COLLAPSED_STORAGE_VALUE

    return { isCollapsed, setIsCollapsed, toggle: () => setIsCollapsed(!isCollapsed) }
}
