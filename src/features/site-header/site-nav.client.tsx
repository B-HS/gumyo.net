'use client'

import { Check, ChevronDown } from 'lucide-react'
import Link from 'next/link'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@sharpening/core/components/dropdown-menu'
import { cn } from '@sharpening/core/lib/cn'
import { useSitePathname } from '@shared/hooks/use-site-pathname'
import { hasNavChildren, isNavItemActive, type NavActiveTarget, resolveNavCurrent } from '@shared/lib/nav-active'
import { BAR_CELL_STATE_CLASS } from '@shared/ui/bar-cell-class.constant'
import type { LinkComponentType } from '@shared/ui/link-component.type'

type SiteNavChild = NavActiveTarget & { label: string }

export type SiteNavItem = SiteNavChild & { children?: readonly SiteNavChild[] }
export type SiteNavProps = { label: string; items: readonly SiteNavItem[]; activePath?: string; linkComponent?: LinkComponentType }

const NAV_CELL_CLASS = 'min-w-10 border-e border-border px-2 md:min-w-11 md:px-2.5 xl:w-bar-cell xl:justify-start xl:px-3.5'

const getCellClass = (isActive: boolean) => cn(NAV_CELL_CLASS, isActive ? BAR_CELL_STATE_CLASS.CURRENT : BAR_CELL_STATE_CLASS.IDLE)

export const SiteNav: FC<SiteNavProps> = ({ label, items, activePath, linkComponent: LinkComponent = Link }) => {
    const sitePathname = useSitePathname()

    const pathname = activePath ?? sitePathname

    return (
        <nav data-slot='site-nav' aria-label={label} className='flex h-full shrink-0 items-stretch'>
            {items.map((item) => {
                if (!hasNavChildren(item)) {
                    const current = resolveNavCurrent(pathname, item)

                    return (
                        <Button key={item.href} asChild variant='ghost' size='bar-sm' className={getCellClass(current !== undefined)}>
                            <LinkComponent href={item.href} aria-current={current}>
                                {item.label}
                            </LinkComponent>
                        </Button>
                    )
                }

                const isActive = [item, ...item.children].some((target) => isNavItemActive(pathname, target))

                return (
                    <DropdownMenu key={item.href}>
                        <DropdownMenuTrigger asChild>
                            <Button
                                type='button'
                                variant='ghost'
                                size='bar-sm'
                                aria-current={isActive ? 'true' : undefined}
                                className={getCellClass(isActive)}>
                                {item.label}
                                <ChevronDown aria-hidden='true' className='size-3 xl:ms-auto' />
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align='start'>
                            {item.children.map((child) => {
                                const current = resolveNavCurrent(pathname, child)

                                return (
                                    <DropdownMenuItem key={child.href} asChild>
                                        <LinkComponent href={child.href} aria-current={current}>
                                            {child.label}
                                            {current ? <Check aria-hidden='true' className='ms-auto' /> : null}
                                        </LinkComponent>
                                    </DropdownMenuItem>
                                )
                            })}
                        </DropdownMenuContent>
                    </DropdownMenu>
                )
            })}
        </nav>
    )
}
