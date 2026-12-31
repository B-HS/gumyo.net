'use client'

import { Search } from 'lucide-react'
import type { FC } from 'react'
import { SidebarNavItem } from '@sharpening/core/components/sidebar'
import { SidebarTooltip } from '@features/app-shell/sidebar-tooltip'
import { useAppSidebar } from '@features/app-shell/use-app-sidebar'
import { ShortcutKbd } from '@shared/ui/shortcut-kbd'

type ConsoleCommandTriggerProps = { shortcutKey: string; onOpen: () => void }

const LABEL = '메뉴 찾기'

/** 36px row above the menu that opens the search. On mobile it closes the menu sheet first. */
export const ConsoleCommandTrigger: FC<ConsoleCommandTriggerProps> = ({ shortcutKey, onOpen }) => {
    const { isCollapsed, closeMobile } = useAppSidebar()

    const handleClick = () => {
        closeMobile()
        onOpen()
    }

    return (
        <SidebarTooltip label={LABEL}>
            <SidebarNavItem
                asChild
                icon={<Search aria-hidden='true' />}
                trailing={<ShortcutKbd shortcutKey={shortcutKey} />}
                isCollapsed={isCollapsed}
                title={undefined}
                className='w-full shrink-0 border-b border-sidebar-border pe-2 text-muted-foreground outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-ring'>
                <button type='button' aria-haspopup='dialog' onClick={handleClick}>
                    {LABEL}
                </button>
            </SidebarNavItem>
        </SidebarTooltip>
    )
}
