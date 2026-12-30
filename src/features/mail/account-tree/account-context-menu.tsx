'use client'

import { ArrowDown, ArrowUp, Clock, MailOpen, RotateCw } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC, ReactElement } from 'react'
import { Spinner } from '@sharpening/core/components/spinner'
import { ActionContextMenu, type ActionContextMenuItem } from '@shared/ui/action-context-menu'

type AccountContextMenuProps = {
    accountId: number
    children: ReactElement
    onSync: (accountId: number) => void
    onHistoricalSync: (accountId: number) => void
    onMarkAllRead: (accountId: number) => void
    isSyncing: boolean
    onMoveUp?: (accountId: number) => void
    onMoveDown?: (accountId: number) => void
    canMoveUp?: boolean
    canMoveDown?: boolean
}

export const AccountContextMenu: FC<AccountContextMenuProps> = ({
    accountId,
    children,
    onSync,
    onHistoricalSync,
    onMarkAllRead,
    isSyncing,
    onMoveUp,
    onMoveDown,
    canMoveUp = false,
    canMoveDown = false,
}) => {
    const t = useTranslations()
    const hasReorderItems = onMoveUp !== undefined || onMoveDown !== undefined

    const items: readonly ActionContextMenuItem[] = [
        {
            key: 'sync',
            label: t('accountMenu.sync'),
            icon: isSyncing ? <Spinner label={t('common.loading')} /> : <RotateCw aria-hidden='true' />,
            isDisabled: isSyncing,
            onSelect: () => onSync(accountId),
        },
        {
            key: 'historical-sync',
            label: t('accountMenu.historicalSync'),
            icon: <Clock aria-hidden='true' />,
            isDisabled: isSyncing,
            onSelect: () => onHistoricalSync(accountId),
        },
        {
            key: 'mark-all-read',
            label: t('accountMenu.markAllRead'),
            icon: <MailOpen aria-hidden='true' />,
            isApart: true,
            onSelect: () => onMarkAllRead(accountId),
        },
        ...(hasReorderItems
            ? [
                  {
                      key: 'move-up',
                      label: t('mail.reorder.moveUp'),
                      icon: <ArrowUp aria-hidden='true' />,
                      isApart: true,
                      isDisabled: !canMoveUp || onMoveUp === undefined,
                      onSelect: () => onMoveUp?.(accountId),
                  },
                  {
                      key: 'move-down',
                      label: t('mail.reorder.moveDown'),
                      icon: <ArrowDown aria-hidden='true' />,
                      isDisabled: !canMoveDown || onMoveDown === undefined,
                      onSelect: () => onMoveDown?.(accountId),
                  },
              ]
            : []),
    ]

    return (
        <ActionContextMenu modal items={items} contentClassName='w-52'>
            {children}
        </ActionContextMenu>
    )
}
