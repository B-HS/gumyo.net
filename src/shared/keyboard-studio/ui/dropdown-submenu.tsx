'use client'

import type { FC, PropsWithChildren } from 'react'
import { DropdownMenuSub, DropdownMenuSubContent, DropdownMenuSubTrigger } from '@shared/ui/dropdown-menu-sub'

const SUBMENU_OFFSET_PX = 4

export type DropdownSubmenuProps = PropsWithChildren<{ label: string }>

/** A submenu for the Sharpening `DropdownMenuContent`, which has none of its own. */
export const DropdownSubmenu: FC<DropdownSubmenuProps> = ({ label, children }) => (
    <DropdownMenuSub>
        <DropdownMenuSubTrigger className='[&_svg]:text-muted-foreground'>{label}</DropdownMenuSubTrigger>
        <DropdownMenuSubContent sideOffset={SUBMENU_OFFSET_PX} alignOffset={0}>
            {children}
        </DropdownMenuSubContent>
    </DropdownMenuSub>
)
