'use client'

import type { FC, ReactNode } from 'react'
import { SidebarFold } from '@features/app-shell/sidebar-fold'
import { SidebarNavLink } from '@features/app-shell/sidebar-nav-link'
import { useAppSidebar } from '@features/app-shell/use-app-sidebar'
import { hasNavChildren, isNavItemActive, isNavParentActive, type NavActiveTarget } from '@shared/lib/nav-active'
import type { LinkComponentType } from '@shared/ui/link-component.type'

type SidebarNavChild = NavActiveTarget & { label: string }
export type SidebarNavItemData = SidebarNavChild & { icon: ReactNode; children?: readonly SidebarNavChild[] }
export type SidebarNavProps = {
    label: string
    items: readonly SidebarNavItemData[]
    activePath: string
    linkComponent?: LinkComponentType
    children?: ReactNode
}

export const SidebarNav: FC<SidebarNavProps> = ({ label, items, activePath, linkComponent, children }) => {
    const { isCollapsed } = useAppSidebar()

    return (
        <nav data-slot='sidebar-nav' aria-label={label} className='flex shrink-0 flex-col'>
            <ul className='flex flex-col'>
                {items.map((item) => (
                    <li key={item.href}>
                        <SidebarNavLink
                            href={item.href}
                            label={item.label}
                            icon={item.icon}
                            isActive={isNavParentActive(activePath, item, isCollapsed)}
                            linkComponent={linkComponent}
                        />
                        {hasNavChildren(item) ? (
                            <SidebarFold isFolded={isCollapsed}>
                                <ul className='flex flex-col'>
                                    {item.children.map((child) => (
                                        <li key={child.href}>
                                            <SidebarNavLink
                                                isNested
                                                href={child.href}
                                                label={child.label}
                                                isActive={isNavItemActive(activePath, child)}
                                                linkComponent={linkComponent}
                                            />
                                        </li>
                                    ))}
                                </ul>
                            </SidebarFold>
                        ) : null}
                    </li>
                ))}
            </ul>
            {children}
        </nav>
    )
}
