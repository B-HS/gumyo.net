'use client'

import { Menu } from 'lucide-react'
import { useContext, type FC } from 'react'
import { AppSidebarContext } from '@features/app-shell/use-app-sidebar'
import { BarIconButton } from '@shared/ui/bar-icon-button'

/**
 * Cell that opens the mobile menu of the surrounding `AppShell`. Renders nothing outside one, so the same screen also works in a public frame.
 */
export const AppSidebarTrigger: FC = () => {
    const sidebar = useContext(AppSidebarContext)
    if (sidebar === null) return null

    const { labels, openMobile } = sidebar

    return (
        <BarIconButton
            data-slot='app-sidebar-trigger'
            label={labels.open}
            hasTooltip={false}
            line='end'
            aria-haspopup='dialog'
            className='md:hidden'
            onClick={openMobile}>
            <Menu aria-hidden='true' className='size-4' />
        </BarIconButton>
    )
}
