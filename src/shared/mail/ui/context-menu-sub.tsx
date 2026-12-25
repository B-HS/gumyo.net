'use client'

import { ChevronRight } from 'lucide-react'
import { ContextMenu as RadixContextMenu } from 'radix-ui'
import type { ComponentProps, FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'

const CONTEXT_MENU_SUB_COLLISION_PADDING_PX = 8
const CONTEXT_MENU_SUB_ALIGN_OFFSET_PX = -5

export const ContextMenuSub: FC<ComponentProps<typeof RadixContextMenu.Sub>> = (props) => (
    <RadixContextMenu.Sub data-slot='context-menu-sub' {...props} />
)

export const ContextMenuSubTrigger: FC<ComponentProps<typeof RadixContextMenu.SubTrigger>> = ({ className, children, ...props }) => (
    <RadixContextMenu.SubTrigger
        data-slot='context-menu-sub-trigger'
        className={cn(
            'relative flex h-7 cursor-default items-center gap-2 rounded-[var(--sp-radius-control)] px-2 text-xs leading-none outline-none select-none focus:bg-muted focus:text-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-40 data-[state=open]:bg-muted data-[state=open]:text-foreground [&_svg]:block [&_svg]:size-3.5 [&_svg]:shrink-0',
            className,
        )}
        {...props}>
        {children}
        <ChevronRight aria-hidden='true' className='ms-auto rtl:rotate-180' />
    </RadixContextMenu.SubTrigger>
)

export const ContextMenuSubContent: FC<ComponentProps<typeof RadixContextMenu.SubContent>> = ({
    className,
    alignOffset = CONTEXT_MENU_SUB_ALIGN_OFFSET_PX,
    collisionPadding = CONTEXT_MENU_SUB_COLLISION_PADDING_PX,
    ...props
}) => (
    <RadixContextMenu.Portal data-slot='context-menu-sub-portal'>
        <RadixContextMenu.SubContent
            data-slot='context-menu-sub-content'
            alignOffset={alignOffset}
            collisionPadding={collisionPadding}
            className={cn(
                'z-50 min-w-44 rounded-none border border-border bg-popover p-1 text-xs text-popover-foreground shadow-lg outline-none data-[state=closed]:animate-sp-overlay-out data-[state=open]:animate-sp-overlay-in',
                className,
            )}
            {...props}
        />
    </RadixContextMenu.Portal>
)
