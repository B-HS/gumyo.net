'use client'

import { ChevronDown, CircleAlert, RotateCw } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC, ReactNode } from 'react'
import { Button } from '@sharpening/core/components/button'
import { Spinner } from '@sharpening/core/components/spinner'
import { Tooltip, TooltipContent, TooltipTrigger } from '@sharpening/core/components/tooltip'
import { cn } from '@sharpening/core/lib/cn'
import type { MailboxAccount } from '@entities/mailbox/mailbox.schema'
import { AccountContextMenu } from '@features/mail/account-tree/account-context-menu'
import { UnreadCount } from '@features/mail/account-tree/unread-count'

const SYNC_ERROR_STATUS = 'error'

type AccountRowProps = {
    account: MailboxAccount
    unreadCount: number
    isOpen: boolean
    isSyncing: boolean
    onSync: (accountId: number) => void
    onHistoricalSync: (accountId: number) => void
    onMarkAllRead: (accountId: number) => void
    onToggle?: () => void
    folderListId?: string
    isReordering?: boolean
    handleSlot?: ReactNode
    onMoveUp?: (accountId: number) => void
    onMoveDown?: (accountId: number) => void
    canMoveUp?: boolean
    canMoveDown?: boolean
}

export const AccountRow: FC<AccountRowProps> = ({
    account,
    unreadCount,
    isOpen,
    isSyncing,
    onSync,
    onHistoricalSync,
    onMarkAllRead,
    onToggle,
    folderListId,
    isReordering = false,
    handleSlot,
    onMoveUp,
    onMoveDown,
    canMoveUp,
    canMoveDown,
}) => {
    const t = useTranslations()
    const accountName = account.displayName ?? account.email
    const hasSyncError = account.lastSyncStatus === SYNC_ERROR_STATUS
    const shouldShowUnread = isReordering || !isOpen

    return (
        <AccountContextMenu
            accountId={account.id}
            onSync={onSync}
            onHistoricalSync={onHistoricalSync}
            onMarkAllRead={onMarkAllRead}
            isSyncing={isSyncing}
            onMoveUp={onMoveUp}
            onMoveDown={onMoveDown}
            canMoveUp={canMoveUp}
            canMoveDown={canMoveDown}>
            <div className='flex h-9 items-stretch select-none pointer-coarse:h-11'>
                {handleSlot}
                {isReordering ? (
                    <div
                        title={account.email}
                        className='flex min-w-0 flex-1 items-center gap-2 ps-3 pe-3 text-xs font-medium text-sidebar-foreground'>
                        <span className='min-w-0 flex-1 truncate leading-normal'>{accountName}</span>
                        <UnreadCount count={unreadCount} />
                    </div>
                ) : (
                    <button
                        type='button'
                        aria-expanded={isOpen}
                        aria-controls={folderListId}
                        title={account.email}
                        onClick={onToggle}
                        className='flex min-w-0 flex-1 items-center gap-2 ps-3 pe-2 text-start text-xs font-medium text-sidebar-foreground transition-colors hover:bg-sidebar-accent/70 focus-visible:-outline-offset-1'>
                        <ChevronDown
                            aria-hidden='true'
                            className={cn('size-3.5 shrink-0 transition-transform', !isOpen && '-rotate-90 rtl:rotate-90')}
                        />
                        <span className='min-w-0 flex-1 truncate leading-normal'>{accountName}</span>
                        {shouldShowUnread && <UnreadCount count={unreadCount} />}
                    </button>
                )}
                {!isReordering && (
                    <div className='flex shrink-0 items-center pe-1 pointer-coarse:gap-4 pointer-coarse:pe-2'>
                        {hasSyncError && (
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <Button
                                        variant='ghost'
                                        size='icon-sm'
                                        aria-label={t('mail.syncErrorTooltip')}
                                        className='text-destructive hover:text-destructive'
                                        onClick={() => onSync(account.id)}
                                        disabled={isSyncing}>
                                        <CircleAlert aria-hidden='true' />
                                    </Button>
                                </TooltipTrigger>
                                <TooltipContent>{t('mail.syncErrorTooltip')}</TooltipContent>
                            </Tooltip>
                        )}
                        <Button
                            variant='ghost'
                            size='icon-sm'
                            aria-label={t('mail.syncNow')}
                            className='text-muted-foreground hover:text-foreground'
                            onClick={() => onSync(account.id)}
                            disabled={isSyncing}>
                            {isSyncing ? <Spinner label={t('common.loading')} className='size-3.5' /> : <RotateCw aria-hidden='true' />}
                        </Button>
                    </div>
                )}
            </div>
        </AccountContextMenu>
    )
}
