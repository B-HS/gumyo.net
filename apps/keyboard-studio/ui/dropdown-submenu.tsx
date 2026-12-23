'use client'

import { ChevronRight } from 'lucide-react'
import { DropdownMenu as RadixDropdownMenu } from 'radix-ui'
import type { ComponentProps, FC } from 'react'
import { cn } from '@lib/utils'

export const DropdownMenuSub = RadixDropdownMenu.Sub

export const DropdownMenuSubTrigger: FC<ComponentProps<typeof RadixDropdownMenu.SubTrigger>> = ({ className, children, ...props }) => (
    <RadixDropdownMenu.SubTrigger
        data-slot='dropdown-menu-sub-trigger'
        className={cn(
            'flex h-8 cursor-default items-center gap-2 rounded-[var(--sp-radius-control)] px-2 text-xs outline-none select-none focus:bg-muted data-[state=open]:bg-muted',
            className,
        )}
        {...props}>
        {children}
        <ChevronRight className='ms-auto size-3.5 text-muted-foreground' />
    </RadixDropdownMenu.SubTrigger>
)

export const DropdownMenuSubContent: FC<ComponentProps<typeof RadixDropdownMenu.SubContent>> = ({ className, ...props }) => (
    <RadixDropdownMenu.Portal>
        <RadixDropdownMenu.SubContent
            data-slot='dropdown-menu-sub-content'
            sideOffset={4}
            className={cn(
                'z-50 min-w-32 rounded-none border border-border bg-popover p-1 text-popover-foreground shadow-lg data-[state=closed]:animate-sp-overlay-out data-[state=open]:animate-sp-overlay-in',
                className,
            )}
            {...props}
        />
    </RadixDropdownMenu.Portal>
)
