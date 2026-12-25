'use client'

import { ChevronRight } from 'lucide-react'
import { DropdownMenu as RadixDropdownMenu } from 'radix-ui'
import type { FC, PropsWithChildren } from 'react'

const SUBMENU_OFFSET_PX = 4
const SUBMENU_COLLISION_PADDING_PX = 8

export type DropdownSubmenuProps = PropsWithChildren<{ label: string }>

/** A submenu for the Sharpening `DropdownMenuContent`, which has none of its own. */
export const DropdownSubmenu: FC<DropdownSubmenuProps> = ({ label, children }) => (
    <RadixDropdownMenu.Sub>
        <RadixDropdownMenu.SubTrigger
            data-slot='dropdown-submenu-trigger'
            className='flex h-7 cursor-default items-center gap-2 rounded-[var(--sp-radius-control)] px-2 text-xs leading-none outline-none select-none focus:bg-muted focus:text-foreground data-[state=open]:bg-muted'>
            {label}
            <ChevronRight aria-hidden className='ms-auto size-3.5 shrink-0 text-muted-foreground' />
        </RadixDropdownMenu.SubTrigger>
        <RadixDropdownMenu.Portal>
            <RadixDropdownMenu.SubContent
                data-slot='dropdown-submenu-content'
                sideOffset={SUBMENU_OFFSET_PX}
                collisionPadding={SUBMENU_COLLISION_PADDING_PX}
                className='z-50 min-w-44 rounded-none border border-border bg-popover p-1 text-xs text-popover-foreground shadow-lg outline-none data-[state=closed]:animate-sp-overlay-out data-[state=open]:animate-sp-overlay-in'>
                {children}
            </RadixDropdownMenu.SubContent>
        </RadixDropdownMenu.Portal>
    </RadixDropdownMenu.Sub>
)
