'use client'

import type { FC, ReactNode } from 'react'
import type { MailboxAccount, MailboxFolder } from '@entities/mailbox/mailbox.schema'
import { AccountRow } from '@features/mail/account-tree/account-row'
import { countUnread } from '@features/mail/folder-label/folder-label'
import { SortableList, type SortableListAnnouncements, type SortableListHandleProps } from '@shared/mail/ui/sortable-list'

type AccountReorderListProps = {
    accounts: MailboxAccount[]
    foldersByAccount: Record<number, MailboxFolder[]>
    syncingAccountIds: Set<number>
    onReorder: (orderedIds: number[]) => void
    announcements: SortableListAnnouncements
    renderHandle: (account: MailboxAccount, handleProps: SortableListHandleProps) => ReactNode
    onSync: (accountId: number) => void
    onHistoricalSync: (accountId: number) => void
    onMarkAllRead: (accountId: number) => void
    onMoveUp?: (accountId: number) => void
    onMoveDown?: (accountId: number) => void
    canMoveUp?: (accountId: number) => boolean
    canMoveDown?: (accountId: number) => boolean
}

export const AccountReorderList: FC<AccountReorderListProps> = ({
    accounts,
    foldersByAccount,
    syncingAccountIds,
    onReorder,
    announcements,
    renderHandle,
    onSync,
    onHistoricalSync,
    onMarkAllRead,
    onMoveUp,
    onMoveDown,
    canMoveUp,
    canMoveDown,
}) => {
    return (
        <SortableList
            items={accounts}
            onReorder={onReorder}
            announcements={announcements}
            renderItem={(account, { itemProps, handleProps }) => (
                <section
                    {...itemProps}
                    aria-label={account.email}
                    className='border-b border-sidebar-border bg-sidebar last:border-b-0 data-[dragging=true]:bg-sidebar-accent'>
                    <AccountRow
                        account={account}
                        unreadCount={countUnread(foldersByAccount[account.id] ?? [])}
                        isOpen={false}
                        isSyncing={syncingAccountIds.has(account.id)}
                        isReordering
                        handleSlot={renderHandle(account, handleProps)}
                        onSync={onSync}
                        onHistoricalSync={onHistoricalSync}
                        onMarkAllRead={onMarkAllRead}
                        onMoveUp={onMoveUp}
                        onMoveDown={onMoveDown}
                        canMoveUp={canMoveUp?.(account.id)}
                        canMoveDown={canMoveDown?.(account.id)}
                    />
                </section>
            )}
        />
    )
}
