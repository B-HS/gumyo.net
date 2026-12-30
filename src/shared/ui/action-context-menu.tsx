'use client'

import { type ComponentProps, type FC, Fragment, type ReactElement } from 'react'
import { ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuSeparator, ContextMenuTrigger } from '@sharpening/core/components/context-menu'
import type { ActionMenuItem } from '@shared/ui/action-menu'
import { DESTRUCTIVE_MENU_ITEM_CLASS } from '@shared/ui/destructive-menu-item.constant'

export type ActionContextMenuItem = Extract<ActionMenuItem, { onSelect: () => void }> & {
    /** Draws a line before the item. The first destructive item has one anyway. */
    isApart?: boolean
}

export type ActionContextMenuProps = Pick<ComponentProps<typeof ContextMenu>, 'modal' | 'onOpenChange'> &
    Pick<ComponentProps<typeof ContextMenuContent>, 'onCloseAutoFocus'> & {
        items: readonly ActionContextMenuItem[]
        /** One DOM element that takes a ref. */
        children: ReactElement
        triggerClassName?: string
        contentClassName?: string
    }

/** Opens actions with a right click, a long press or the menu key. Without any the browser opens its own menu. */
export const ActionContextMenu: FC<ActionContextMenuProps> = ({
    items,
    children,
    triggerClassName,
    contentClassName,
    modal = false,
    onOpenChange,
    onCloseAutoFocus,
}) => {
    const firstDestructiveIndex = items.findIndex(({ isDestructive }) => isDestructive)

    if (items.length === 0) return children

    return (
        <ContextMenu modal={modal} onOpenChange={onOpenChange}>
            <ContextMenuTrigger asChild className={triggerClassName}>
                {children}
            </ContextMenuTrigger>
            <ContextMenuContent className={contentClassName} onCloseAutoFocus={onCloseAutoFocus}>
                {items.map(({ key, label, icon, isDestructive, isDisabled, isApart, onSelect }, index) => (
                    <Fragment key={key}>
                        {index > 0 && (isApart || index === firstDestructiveIndex) ? <ContextMenuSeparator /> : null}
                        <ContextMenuItem
                            data-action={key}
                            disabled={isDisabled}
                            onSelect={onSelect}
                            className={isDestructive ? DESTRUCTIVE_MENU_ITEM_CLASS : undefined}>
                            {icon}
                            {label}
                        </ContextMenuItem>
                    </Fragment>
                ))}
            </ContextMenuContent>
        </ContextMenu>
    )
}
