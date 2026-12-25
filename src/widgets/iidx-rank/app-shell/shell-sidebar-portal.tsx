'use client'

import { type FC, type PropsWithChildren, useContext } from 'react'
import { createPortal } from 'react-dom'
import { useIsHydrated } from '@shared/hooks/use-is-hydrated'
import { ShellSidebarSlotContext } from '@widgets/iidx-rank/app-shell/shell-sidebar-slot-context'

/**
 * Draws its children below the menu of the sidebar. Renders nothing while the mobile menu is closed.
 */
export const ShellSidebarPortal: FC<PropsWithChildren> = ({ children }) => {
    const slot = useContext(ShellSidebarSlotContext)
    const isHydrated = useIsHydrated()
    if (!isHydrated || !slot) return null

    return createPortal(children, slot)
}
