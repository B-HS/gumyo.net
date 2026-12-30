'use client'

import type { FC } from 'react'
import type { MailboxAccount, MailboxFolder } from '@entities/mailbox/mailbox.schema'
import { AccountReorderRow, type AccountReorderRowProps } from '@features/mail/account-tree/account-reorder-row'
import { countUnread } from '@features/mail/folder-label/folder-label'
import { SortableRows, type SortableRowsProps } from '@features/sortable-rows/sortable-rows'

type AccountReorderListProps = Pick<AccountReorderRowProps, 'onSync' | 'onHistoricalSync' | 'onMarkAllRead' | 'onMoveUp' | 'onMoveDown'> &
    Pick<SortableRowsProps, 'ids' | 'labels' | 'onReorder'> & {
        accounts: MailboxAccount[]
        foldersByAccount: Record<number, MailboxFolder[]>
        syncingAccountIds: Set<number>
        canMoveUp?: (accountId: number) => boolean
        canMoveDown?: (accountId: number) => boolean
    }

export const AccountReorderList: FC<AccountReorderListProps> = ({
    accounts,
    foldersByAccount,
    syncingAccountIds,
    ids,
    labels,
    onReorder,
    canMoveUp,
    canMoveDown,
    ...rowProps
}) => (
    <SortableRows ids={ids} labels={labels} onReorder={onReorder}>
        {accounts.map((account) => (
            <AccountReorderRow
                key={account.id}
                account={account}
                unreadCount={countUnread(foldersByAccount[account.id] ?? [])}
                isSyncing={syncingAccountIds.has(account.id)}
                canMoveUp={canMoveUp?.(account.id)}
                canMoveDown={canMoveDown?.(account.id)}
                {...rowProps}
            />
        ))}
    </SortableRows>
)
