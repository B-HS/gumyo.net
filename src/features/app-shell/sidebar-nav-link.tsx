'use client'

import Link from 'next/link'
import type { FC, ReactNode } from 'react'
import { SidebarNavItem } from '@sharpening/core/components/sidebar'
import { cn } from '@sharpening/core/lib/cn'
import { SidebarTooltip } from '@features/app-shell/sidebar-tooltip'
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
 * One 36px sidebar row, a link or with `onPress` a button. When the sidebar is collapsed the icon stays where it is, the label is cut off and a tooltip shows it.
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

    return (
        <SidebarTooltip label={label}>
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
                className={cn('w-full outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-ring', isNested && 'ps-10.5')}>
                {'href' in target ? (
                    <LinkComponent href={target.href}>{label}</LinkComponent>
                ) : (
                    <button type='button' onClick={target.onPress}>
                        {label}
                    </button>
                )}
            </SidebarNavItem>
        </SidebarTooltip>
    )
}
