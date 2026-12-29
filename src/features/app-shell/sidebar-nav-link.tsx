'use client'

import Link from 'next/link'
import type { FC, ReactNode } from 'react'
import { SidebarNavItem } from '@sharpening/core/components/sidebar'
import { Tooltip, TooltipContent, TooltipTrigger } from '@sharpening/core/components/tooltip'
import { cn } from '@sharpening/core/lib/cn'
import { useAppSidebar } from '@features/app-shell/use-app-sidebar'
import type { LinkComponentType } from '@shared/ui/link-component.type'

export type SidebarNavLinkProps = ({ href: string } | { onPress: () => void }) & {
    label: string
    icon?: ReactNode
    isActive?: boolean
    isNested?: boolean
    trailing?: ReactNode
    linkComponent?: LinkComponentType
}

/**
 * One 36px sidebar row, a link or with `onPress` a button. When the sidebar is collapsed only the icon stays and the label moves to a tooltip.
 */
export const SidebarNavLink: FC<SidebarNavLinkProps> = ({
    label,
    icon,
    isActive = false,
    isNested = false,
    trailing,
    linkComponent: LinkComponent = Link,
    ...target
}) => {
    const { isCollapsed } = useAppSidebar()

    const link = (
        <SidebarNavItem
            asChild
            icon={
                icon ? (
                    <span aria-hidden='true' className='flex [&_svg]:block [&_svg]:size-4'>
                        {icon}
                    </span>
                ) : undefined
            }
            isActive={isActive}
            isCollapsed={isCollapsed}
            trailing={trailing}
            title={undefined}
            className={cn(
                'w-full outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-ring',
                !isCollapsed && 'px-3.5',
                isNested && 'ps-10',
            )}>
            {'href' in target ? (
                <LinkComponent href={target.href}>{label}</LinkComponent>
            ) : (
                <button type='button' onClick={target.onPress}>
                    {label}
                </button>
            )}
        </SidebarNavItem>
    )

    if (!isCollapsed) return link

    return (
        <Tooltip>
            <TooltipTrigger asChild>{link}</TooltipTrigger>
            <TooltipContent side='right'>{label}</TooltipContent>
        </Tooltip>
    )
}
