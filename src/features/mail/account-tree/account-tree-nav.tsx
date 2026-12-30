'use client'

import { Mail, Plus } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useId, useState, type FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { Empty } from '@sharpening/core/components/empty'
import { Skeleton } from '@sharpening/core/components/skeleton'
import type { MailboxAccount, MailboxFolder } from '@entities/mailbox/mailbox.schema'
import { AccountRow } from '@features/mail/account-tree/account-row'
import { FolderContextMenu } from '@features/mail/account-tree/folder-context-menu'
import { FolderNavItem } from '@features/mail/account-tree/folder-nav-item'
import { countUnread, FOLDER_ICON, getFolderDisplayType, getNavigableFolders } from '@features/mail/folder-label/folder-label'
import { useFolderName } from '@features/mail/folder-label/use-folder-name'
import { Link } from '@shared/mail/i18n/navigation'
import { LoadingRegion } from '@shared/ui/loading-region'

const SKELETON_ACCOUNT_KEYS = [0, 1]
const SKELETON_FOLDER_KEYS = [0, 1, 2]

type AccountTreeNavProps = {
    accounts: MailboxAccount[]
    foldersByAccount: Record<number, MailboxFolder[]>
    selectedFolderId: number | undefined
    starredAccountId: number | undefined
    onFolderSelect: (folder: MailboxFolder) => void
    onStarredSelect: (accountId: number) => void
    onSync: (accountId: number) => void
    onHistoricalSync: (accountId: number) => void
    onMarkAllRead: (params: { accountId?: number; folderId?: number }) => void
    isLoading?: boolean
    syncingAccountIds: Set<number>
    openState?: Record<number, boolean>
    onToggleAccount?: (accountId: number) => void
    onMoveUp?: (accountId: number) => void
    onMoveDown?: (accountId: number) => void
    canMoveUp?: (accountId: number) => boolean
    canMoveDown?: (accountId: number) => boolean
}

export const AccountTreeNav: FC<AccountTreeNavProps> = ({
    accounts,
    foldersByAccount,
    selectedFolderId,
    starredAccountId,
    onFolderSelect,
    onStarredSelect,
    onSync,
    onHistoricalSync,
    onMarkAllRead,
    isLoading,
    syncingAccountIds,
    openState,
    onToggleAccount,
    onMoveUp,
    onMoveDown,
    canMoveUp,
    canMoveDown,
}) => {
    const [internalOpenState, setInternalOpenState] = useState<Record<number, boolean>>({})
    const t = useTranslations()
    const getFolderName = useFolderName()
    const folderListIdPrefix = useId()
    const resolvedOpenState = openState ?? internalOpenState

    const toggleAccount = (accountId: number) => {
        if (onToggleAccount) {
            onToggleAccount(accountId)
            return
        }
        setInternalOpenState((prev) => ({ ...prev, [accountId]: !(prev[accountId] ?? true) }))
    }

    const renderStarredItem = (accountId: number) => (
        <li key='starred'>
            <FolderNavItem
                icon={FOLDER_ICON.starred}
                label={t('mail.starred')}
                isActive={starredAccountId === accountId}
                onClick={() => onStarredSelect(accountId)}
            />
        </li>
    )

    const renderFolderItem = (folder: MailboxFolder) => {
        return (
            <li key={folder.id}>
                <FolderContextMenu folderId={folder.id} onMarkAllRead={(folderId) => onMarkAllRead({ folderId })}>
                    <FolderNavItem
                        icon={FOLDER_ICON[getFolderDisplayType(folder)]}
                        label={getFolderName(folder)}
                        isActive={selectedFolderId === folder.id}
                        unreadCount={folder.unreadCount}
                        onClick={() => onFolderSelect(folder)}
                    />
                </FolderContextMenu>
            </li>
        )
    }

    if (isLoading) {
        return (
            <LoadingRegion label={t('common.loading')}>
                {SKELETON_ACCOUNT_KEYS.map((accountKey) => (
                    <div key={accountKey} className='border-b border-sidebar-border pb-1 last:border-b-0'>
                        <div className='flex h-9 items-center ps-3 pointer-coarse:h-11'>
                            <Skeleton className='h-3 w-32' />
                        </div>
                        {SKELETON_FOLDER_KEYS.map((folderKey) => (
                            <div key={folderKey} className='flex h-8 items-center gap-2.5 ps-8'>
                                <Skeleton className='size-4' />
                                <Skeleton className='h-3 w-20' />
                            </div>
                        ))}
                    </div>
                ))}
            </LoadingRegion>
        )
    }

    if (accounts.length === 0) {
        return (
            <Empty
                className='min-h-0 bg-sidebar px-2 py-8'
                icon={<Mail aria-hidden='true' className='size-6' />}
                title={t('mail.noAccountsSidebar')}
                description={t('mail.noAccountsSidebarDesc')}
                action={
                    <Button variant='outline' size='sm' asChild>
                        <Link href='/mail/settings'>
                            <Plus aria-hidden='true' />
                            {t('mail.addAccount')}
                        </Link>
                    </Button>
                }
            />
        )
    }

    return (
        <div>
            {accounts.map((account) => {
                const accountFolders = foldersByAccount[account.id] ?? []
                const [firstFolder, ...restFolders] = getNavigableFolders(accountFolders)
                const isOpen = resolvedOpenState[account.id] ?? true
                const folderListId = `${folderListIdPrefix}-${account.id}`

                return (
                    <section key={account.id} aria-label={account.email} className='border-b border-sidebar-border last:border-b-0'>
                        <AccountRow
                            account={account}
                            unreadCount={countUnread(accountFolders)}
                            isOpen={isOpen}
                            isSyncing={syncingAccountIds.has(account.id)}
                            onToggle={() => toggleAccount(account.id)}
                            folderListId={folderListId}
                            onSync={onSync}
                            onHistoricalSync={onHistoricalSync}
                            onMarkAllRead={(accountId) => onMarkAllRead({ accountId })}
                            onMoveUp={onMoveUp}
                            onMoveDown={onMoveDown}
                            canMoveUp={canMoveUp?.(account.id)}
                            canMoveDown={canMoveDown?.(account.id)}
                        />
                        <ul id={folderListId} hidden={!isOpen} className='pb-1'>
                            {firstFolder && renderFolderItem(firstFolder)}
                            {renderStarredItem(account.id)}
                            {restFolders.map(renderFolderItem)}
                        </ul>
                    </section>
                )
            })}
        </div>
    )
}
