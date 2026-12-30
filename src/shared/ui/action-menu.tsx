'use client'

import Link from 'next/link'
import { type ComponentProps, type FC, Fragment, type ReactElement, type ReactNode, useRef } from 'react'
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@sharpening/core/components/dropdown-menu'
import { cn } from '@sharpening/core/lib/cn'
import { DESTRUCTIVE_MENU_ITEM_CLASS } from '@shared/ui/destructive-menu-item.constant'
import type { LinkComponentType } from '@shared/ui/link-component.type'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'

export type ActionMenuItem = { key: string; label: string; icon?: ReactNode; isDestructive?: boolean; isDisabled?: boolean } & (
    { href: string } | { onSelect: () => void }
)

export type ActionMenuProps = Pick<ComponentProps<typeof DropdownMenuContent>, 'align' | 'side'> & {
    trigger: ReactElement
    label?: ReactNode
    items: readonly ActionMenuItem[]
    linkComponent?: LinkComponentType
    contentClassName?: string
}

/**
 * Menu of actions and links behind one button. Renders nothing without items.
 * Focus returns to the button before `onSelect` runs, so a dialog opened there gives focus back to it, and focus moved by `onSelect` is kept.
 */
export const ActionMenu: FC<ActionMenuProps> = ({
    trigger,
    label,
    items,
    align = 'end',
    side,
    linkComponent: LinkComponent = Link,
    contentClassName,
}) => {
    const triggerRef = useRef<HTMLButtonElement>(null)

    const firstDestructiveIndex = items.findIndex(({ isDestructive }) => isDestructive)

    const handleSelect = (onSelect: () => void) => {
        triggerRef.current?.focus({ preventScroll: true })
        onSelect()
    }

    if (items.length === 0) return null

    return (
        <DropdownMenu modal={false}>
            <DropdownMenuTrigger ref={triggerRef} asChild>
                {trigger}
            </DropdownMenuTrigger>
            <DropdownMenuContent
                data-slot='action-menu'
                align={align}
                side={side}
                className={cn('flex max-w-(--radix-dropdown-menu-content-available-width) flex-col p-0', contentClassName)}>
                <ScrollFrame contentClassName='p-1'>
                    {label ? <DropdownMenuLabel>{label}</DropdownMenuLabel> : null}
                    {items.map((item, index) => {
                        const content = (
                            <>
                                {item.icon ? (
                                    <span aria-hidden='true' className='shrink-0'>
                                        {item.icon}
                                    </span>
                                ) : null}
                                <span className='min-w-0 truncate leading-normal'>{item.label}</span>
                            </>
                        )
                        const itemProps = {
                            'data-action': item.key,
                            'disabled': item.isDisabled,
                            'className': item.isDestructive ? DESTRUCTIVE_MENU_ITEM_CLASS : undefined,
                        }

                        return (
                            <Fragment key={item.key}>
                                {index > 0 && index === firstDestructiveIndex ? <DropdownMenuSeparator /> : null}
                                {'href' in item ? (
                                    <DropdownMenuItem asChild {...itemProps}>
                                        <LinkComponent href={item.href}>{content}</LinkComponent>
                                    </DropdownMenuItem>
                                ) : (
                                    <DropdownMenuItem {...itemProps} onSelect={() => handleSelect(item.onSelect)}>
                                        {content}
                                    </DropdownMenuItem>
                                )}
                            </Fragment>
                        )
                    })}
                </ScrollFrame>
            </DropdownMenuContent>
        </DropdownMenu>
    )
}
