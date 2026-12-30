'use client'

import { ChevronRight } from 'lucide-react'
import { ContextMenu as RadixContextMenu } from 'radix-ui'
import type { ComponentProps, FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { SUBMENU_ALIGN_OFFSET_PX, SUBMENU_COLLISION_PADDING_PX, SUBMENU_CONTENT_CLASS, SUBMENU_TRIGGER_CLASS } from '@shared/ui/submenu.constant'

export const ContextMenuSub: FC<ComponentProps<typeof RadixContextMenu.Sub>> = (props) => (
    <RadixContextMenu.Sub data-slot='context-menu-sub' {...props} />
)

export const ContextMenuSubTrigger: FC<ComponentProps<typeof RadixContextMenu.SubTrigger>> = ({ className, children, ...props }) => (
    <RadixContextMenu.SubTrigger data-slot='context-menu-sub-trigger' className={cn(SUBMENU_TRIGGER_CLASS, className)} {...props}>
        {children}
        <ChevronRight aria-hidden='true' className='ms-auto rtl:rotate-180' />
    </RadixContextMenu.SubTrigger>
)

export const ContextMenuSubContent: FC<ComponentProps<typeof RadixContextMenu.SubContent>> = ({
    className,
    alignOffset = SUBMENU_ALIGN_OFFSET_PX,
    collisionPadding = SUBMENU_COLLISION_PADDING_PX,
    ...props
}) => (
    <RadixContextMenu.Portal data-slot='context-menu-sub-portal'>
        <RadixContextMenu.SubContent
            data-slot='context-menu-sub-content'
            alignOffset={alignOffset}
            collisionPadding={collisionPadding}
            className={cn(SUBMENU_CONTENT_CLASS, 'min-w-44', className)}
            {...props}
        />
    </RadixContextMenu.Portal>
)
