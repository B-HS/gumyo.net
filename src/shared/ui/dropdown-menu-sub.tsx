'use client'

import { ChevronRight } from 'lucide-react'
import { DropdownMenu as RadixDropdownMenu } from 'radix-ui'
import type { ComponentProps, FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { SUBMENU_ALIGN_OFFSET_PX, SUBMENU_COLLISION_PADDING_PX, SUBMENU_CONTENT_CLASS, SUBMENU_TRIGGER_CLASS } from '@shared/ui/submenu.constant'

export const DropdownMenuSub: FC<ComponentProps<typeof RadixDropdownMenu.Sub>> = (props) => (
    <RadixDropdownMenu.Sub data-slot='dropdown-menu-sub' {...props} />
)

export const DropdownMenuSubTrigger: FC<ComponentProps<typeof RadixDropdownMenu.SubTrigger>> = ({ className, children, ...props }) => (
    <RadixDropdownMenu.SubTrigger data-slot='dropdown-menu-sub-trigger' className={cn(SUBMENU_TRIGGER_CLASS, className)} {...props}>
        {children}
        <ChevronRight aria-hidden='true' className='ms-auto rtl:rotate-180' />
    </RadixDropdownMenu.SubTrigger>
)

export const DropdownMenuSubContent: FC<ComponentProps<typeof RadixDropdownMenu.SubContent>> = ({
    className,
    alignOffset = SUBMENU_ALIGN_OFFSET_PX,
    collisionPadding = SUBMENU_COLLISION_PADDING_PX,
    ...props
}) => (
    <RadixDropdownMenu.Portal data-slot='dropdown-menu-sub-portal'>
        <RadixDropdownMenu.SubContent
            data-slot='dropdown-menu-sub-content'
            alignOffset={alignOffset}
            collisionPadding={collisionPadding}
            className={cn(
                SUBMENU_CONTENT_CLASS,
                'max-w-(--radix-dropdown-menu-content-available-width) min-w-[min(11rem,var(--radix-dropdown-menu-content-available-width))]',
                className,
            )}
            {...props}
        />
    </RadixDropdownMenu.Portal>
)
