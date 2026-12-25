'use client'

import Link from 'next/link'
import type { FC, ReactNode } from 'react'
import { SidebarNavItem } from '@sharpening/core/components/sidebar'
import { Tooltip, TooltipContent, TooltipTrigger } from '@sharpening/core/components/tooltip'
import { cn } from '@sharpening/core/lib/cn'
import { useAppSidebar } from '@features/app-shell/use-app-sidebar'
import { CountText } from '@shared/ui/count-text'
import type { LinkComponentType } from '@shared/ui/link-component.type'

export type SidebarNavLinkProps = {
    href: string
    label: string
    icon?: ReactNode
    count?: number
    isActive?: boolean
    isNested?: boolean
    linkComponent?: LinkComponentType
}

/**
 * One 36px sidebar row. When the sidebar is collapsed only the icon stays and the label moves to a tooltip.
 */
export const SidebarNavLink: FC<SidebarNavLinkProps> = ({
    href,
    label,
    icon,
    count,
    isActive = false,
    isNested = false,
    linkComponent: LinkComponent = Link,
}) => {
    const { isCollapsed } = useAppSidebar()

    const hasCount = count !== undefined && !isCollapsed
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
            title={undefined}
            className={cn(
                'outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-ring',
                !isCollapsed && 'px-3.5',
                isNested && 'ps-10',
                hasCount && '*:last:flex *:last:min-w-0 *:last:flex-1 *:last:items-center *:last:gap-2.5',
            )}>
            <LinkComponent href={href}>
                {hasCount ? (
                    <>
                        <span className='min-w-0 flex-1 truncate'>{label}</span>
                        <CountText value={count} />
                    </>
                ) : (
                    label
                )}
            </LinkComponent>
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
