'use client'

import { Search } from 'lucide-react'
import type { FC } from 'react'
import { SidebarNavItem } from '@sharpening/core/components/sidebar'
import { Tooltip, TooltipContent, TooltipTrigger } from '@sharpening/core/components/tooltip'
import { cn } from '@sharpening/core/lib/cn'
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

    const trigger = (
        <SidebarNavItem
            asChild
            icon={<Search aria-hidden='true' />}
            trailing={<ShortcutKbd shortcutKey={shortcutKey} />}
            isCollapsed={isCollapsed}
            title={undefined}
            className={cn(
                'w-full shrink-0 border-b border-sidebar-border text-muted-foreground outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-ring',
                !isCollapsed && 'ps-3.5 pe-2',
            )}>
            <button type='button' aria-haspopup='dialog' onClick={handleClick}>
                {LABEL}
            </button>
        </SidebarNavItem>
    )

    if (!isCollapsed) return trigger

    return (
        <Tooltip>
            <TooltipTrigger asChild>{trigger}</TooltipTrigger>
            <TooltipContent side='right'>{LABEL}</TooltipContent>
        </Tooltip>
    )
}
