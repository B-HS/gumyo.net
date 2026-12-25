'use client'

import { ChevronRight } from 'lucide-react'
import { DropdownMenu as RadixDropdownMenu } from 'radix-ui'
import type { ComponentProps, FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'

const DROPDOWN_MENU_SUB_COLLISION_PADDING_PX = 8
const DROPDOWN_MENU_SUB_ALIGN_OFFSET_PX = -5

export const DropdownMenuSub: FC<ComponentProps<typeof RadixDropdownMenu.Sub>> = (props) => (
    <RadixDropdownMenu.Sub data-slot='dropdown-menu-sub' {...props} />
)

export const DropdownMenuSubTrigger: FC<ComponentProps<typeof RadixDropdownMenu.SubTrigger>> = ({ className, children, ...props }) => (
    <RadixDropdownMenu.SubTrigger
        data-slot='dropdown-menu-sub-trigger'
        className={cn(
            'relative flex h-7 cursor-default items-center gap-2 rounded-[var(--sp-radius-control)] px-2 text-xs leading-none outline-none select-none focus:bg-muted focus:text-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-40 data-[state=open]:bg-muted data-[state=open]:text-foreground [&_svg]:block [&_svg]:size-3.5 [&_svg]:shrink-0',
            className,
        )}
        {...props}>
        {children}
        <ChevronRight aria-hidden='true' className='ms-auto rtl:rotate-180' />
    </RadixDropdownMenu.SubTrigger>
)

export const DropdownMenuSubContent: FC<ComponentProps<typeof RadixDropdownMenu.SubContent>> = ({
    className,
    alignOffset = DROPDOWN_MENU_SUB_ALIGN_OFFSET_PX,
    collisionPadding = DROPDOWN_MENU_SUB_COLLISION_PADDING_PX,
    ...props
}) => (
    <RadixDropdownMenu.Portal data-slot='dropdown-menu-sub-portal'>
        <RadixDropdownMenu.SubContent
            data-slot='dropdown-menu-sub-content'
            alignOffset={alignOffset}
            collisionPadding={collisionPadding}
            className={cn(
                'z-50 max-w-(--radix-dropdown-menu-content-available-width) min-w-[min(11rem,var(--radix-dropdown-menu-content-available-width))] rounded-none border border-border bg-popover p-1 text-xs text-popover-foreground shadow-lg outline-none data-[state=closed]:animate-sp-overlay-out data-[state=open]:animate-sp-overlay-in',
                className,
            )}
            {...props}
        />
    </RadixDropdownMenu.Portal>
)
