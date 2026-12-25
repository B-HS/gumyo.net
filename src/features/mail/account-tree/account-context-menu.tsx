'use client'

import { ArrowDown, ArrowUp, Clock, MailOpen, RotateCw } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC, ReactNode } from 'react'
import { ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuSeparator, ContextMenuTrigger } from '@sharpening/core/components/context-menu'
import { Spinner } from '@sharpening/core/components/spinner'

type AccountContextMenuProps = {
    accountId: number
    children: ReactNode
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

    return (
        <ContextMenu>
            <ContextMenuTrigger asChild>{children}</ContextMenuTrigger>
            <ContextMenuContent className='w-52'>
                <ContextMenuItem onClick={() => onSync(accountId)} disabled={isSyncing}>
                    {isSyncing ? <Spinner label={t('common.loading')} /> : <RotateCw aria-hidden='true' />}
                    {t('accountMenu.sync')}
                </ContextMenuItem>
                <ContextMenuItem onClick={() => onHistoricalSync(accountId)} disabled={isSyncing}>
                    <Clock aria-hidden='true' />
                    {t('accountMenu.historicalSync')}
                </ContextMenuItem>
                <ContextMenuSeparator />
                <ContextMenuItem onClick={() => onMarkAllRead(accountId)}>
                    <MailOpen aria-hidden='true' />
                    {t('accountMenu.markAllRead')}
                </ContextMenuItem>
                {hasReorderItems && (
                    <>
                        <ContextMenuSeparator />
                        <ContextMenuItem onClick={() => onMoveUp?.(accountId)} disabled={!canMoveUp || onMoveUp === undefined}>
                            <ArrowUp aria-hidden='true' />
                            {t('mail.reorder.moveUp')}
                        </ContextMenuItem>
                        <ContextMenuItem onClick={() => onMoveDown?.(accountId)} disabled={!canMoveDown || onMoveDown === undefined}>
                            <ArrowDown aria-hidden='true' />
                            {t('mail.reorder.moveDown')}
                        </ContextMenuItem>
                    </>
                )}
            </ContextMenuContent>
        </ContextMenu>
    )
}
