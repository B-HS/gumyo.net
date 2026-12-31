'use client'

import { type FC, type ReactElement, useState } from 'react'
import { Tooltip, TooltipContent, TooltipTrigger } from '@sharpening/core/components/tooltip'
import { useAppSidebar } from '@features/app-shell/use-app-sidebar'

type SidebarTooltipProps = {
    label: string
    /** One DOM element, or a component that passes its props to one. */
    children: ReactElement
}

/** Shows the name of a row while the sidebar is collapsed. The row stays the same element in both states and keeps its focus. */
export const SidebarTooltip: FC<SidebarTooltipProps> = ({ label, children }) => {
    const [isOpen, setIsOpen] = useState(false)

    const { isCollapsed } = useAppSidebar()

    const handleOpenChange = (isNextOpen: boolean) => setIsOpen(isCollapsed && isNextOpen)

    if (isOpen && !isCollapsed) {
        setIsOpen(false)
    }

    return (
        <Tooltip open={isOpen} onOpenChange={handleOpenChange}>
            <TooltipTrigger asChild>{children}</TooltipTrigger>
            <TooltipContent side='right'>{label}</TooltipContent>
        </Tooltip>
    )
}
