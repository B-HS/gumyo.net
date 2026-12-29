'use client'

import { type FC, Fragment, type ReactElement } from 'react'
import { ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuSeparator, ContextMenuTrigger } from '@sharpening/core/components/context-menu'
import type { MemoAction } from '@features/memo/memo-action/memo-action.type'

type ActionContextMenuProps = { actions: readonly MemoAction[]; children: ReactElement }

/** Opens the actions of a row with a right click, a long press or the menu key. Without any the browser opens its own menu. */
export const ActionContextMenu: FC<ActionContextMenuProps> = ({ actions, children }) => {
    if (actions.length === 0) return children

    return (
        <ContextMenu modal={false}>
            <ContextMenuTrigger asChild>{children}</ContextMenuTrigger>
            <ContextMenuContent>
                {actions.map(({ key, label, icon, isDestructive = false, onSelect }, index) => (
                    <Fragment key={key}>
                        {isDestructive && index > 0 ? <ContextMenuSeparator /> : null}
                        <ContextMenuItem
                            data-action={key}
                            onSelect={onSelect}
                            className={isDestructive ? 'text-destructive focus:text-destructive' : undefined}>
                            {icon}
                            {label}
                        </ContextMenuItem>
                    </Fragment>
                ))}
            </ContextMenuContent>
        </ContextMenu>
    )
}
