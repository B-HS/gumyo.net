'use client'

import { useSidebarCollapsed } from '@features/mail/sidebar-footer/use-sidebar-collapsed'
import { useStoredValue, writeStoredValue } from '@shared/hooks/use-stored-value'
import { useIsCompactResolved } from '@shared/mail/hooks/use-is-compact'
import { isViewMode, type ViewMode } from '@widgets/mail/site-header/site-header.client'

const VIEW_MODE_STORAGE_KEY = 'mail-view-mode'
const DEFAULT_VIEW_MODE: ViewMode = 'right'

const setViewMode = (mode: ViewMode) => writeStoredValue(VIEW_MODE_STORAGE_KEY, mode)

/** Reads how this browser lays out the mail screen. `isCompact` is `undefined` until the width is known. */
export const useViewSettings = () => {
    const storedViewMode = useStoredValue(VIEW_MODE_STORAGE_KEY)
    const isCompact = useIsCompactResolved()
    const { isCollapsed: isSidebarCollapsed, toggle: toggleSidebar } = useSidebarCollapsed()
    const viewMode = isViewMode(storedViewMode) ? storedViewMode : DEFAULT_VIEW_MODE

    return { viewMode, setViewMode, isCompact, isSinglePane: isCompact === true || viewMode === 'list', isSidebarCollapsed, toggleSidebar }
}
