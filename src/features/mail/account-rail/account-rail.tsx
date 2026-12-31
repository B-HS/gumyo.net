'use client'

import { CircleAlert, Plus } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { Separator } from '@sharpening/core/components/separator'
import { SidebarNavItem } from '@sharpening/core/components/sidebar'
import { Skeleton } from '@sharpening/core/components/skeleton'
import { Spinner } from '@sharpening/core/components/spinner'
import { cn } from '@sharpening/core/lib/cn'
import type { MailboxAccount, MailboxFolder } from '@entities/mailbox/mailbox.schema'
import { countUnread, FOLDER_ICON, getFolderDisplayType, getNavigableFolders } from '@features/mail/folder-label/folder-label'
import { useFolderName } from '@features/mail/folder-label/use-folder-name'
import { SIDEBAR_RAIL_WIDTH_CLASS } from '@features/app-shell/sidebar-cell-class.constant'
import { Link } from '@shared/mail/i18n/navigation'
import { LoadingRegion } from '@shared/ui/loading-region'
import { UserAvatar } from '@shared/ui/user-avatar'

const SKELETON_ACCOUNT_KEYS = [0, 1]
const UNREAD_BADGE_LIMIT = 99

type AccountRailProps = {
    accounts: MailboxAccount[]
    foldersByAccount: Record<number, MailboxFolder[]>
    currentAccountId: number | undefined
    selectedFolderId: number | undefined
    starredAccountId: number | undefined
    onAccountSwitch: (accountId: number) => void
    onFolderSelect: (folder: MailboxFolder) => void
    onStarredSelect: (accountId: number) => void
    isLoading?: boolean
    isError?: boolean
    isRetrying?: boolean
    onRetry?: () => void
}

const formatUnreadBadge = (count: number) => (count > UNREAD_BADGE_LIMIT ? `${UNREAD_BADGE_LIMIT}+` : String(count))

export const AccountRail: FC<AccountRailProps> = ({
    accounts,
    foldersByAccount,
    currentAccountId,
    selectedFolderId,
    starredAccountId,
    onAccountSwitch,
    onFolderSelect,
    onStarredSelect,
    isLoading = false,
    isError = false,
    isRetrying = false,
    onRetry,
}) => {
    const t = useTranslations()
    const getFolderName = useFolderName()
    const currentAccount = accounts.find((account) => account.id === currentAccountId)
    const [firstFolder, ...restFolders] = currentAccount ? getNavigableFolders(foldersByAccount[currentAccount.id] ?? []) : []

    const renderFolderItem = (folder: MailboxFolder) => {
        const FolderIcon = FOLDER_ICON[getFolderDisplayType(folder)]

        return (
            <SidebarNavItem
                key={folder.id}
                asChild
                isCollapsed
                isActive={selectedFolderId === folder.id}
                icon={<FolderIcon aria-hidden='true' />}
                className='w-full'>
                <button type='button' onClick={() => onFolderSelect(folder)}>
                    {getFolderName(folder)}
                </button>
            </SidebarNavItem>
        )
    }

    const renderStarredItem = (accountId: number) => (
        <SidebarNavItem
            key='starred'
            asChild
            isCollapsed
            isActive={starredAccountId === accountId}
            icon={<FOLDER_ICON.starred aria-hidden='true' />}
            className='w-full'>
            <button type='button' onClick={() => onStarredSelect(accountId)}>
                {t('mail.starred')}
            </button>
        </SidebarNavItem>
    )

    if (isLoading) {
        return (
            <LoadingRegion label={t('common.loading')}>
                {SKELETON_ACCOUNT_KEYS.map((accountKey) => (
                    <div key={accountKey} className={cn('flex h-9 items-center justify-center', SIDEBAR_RAIL_WIDTH_CLASS)}>
                        <Skeleton className='size-6' />
                    </div>
                ))}
            </LoadingRegion>
        )
    }

    if (isError) {
        return (
            <div role='alert' className={cn('flex justify-center py-2', SIDEBAR_RAIL_WIDTH_CLASS)}>
                <span className='sr-only'>{t('mail.accountsLoadError')}</span>
                <Button
                    variant='ghost'
                    size='icon-sm'
                    aria-label={t('mail.retry')}
                    title={t('mail.accountsLoadError')}
                    className='text-destructive hover:text-destructive'
                    onClick={onRetry}
                    disabled={isRetrying}>
                    {isRetrying ? <Spinner label={t('common.loading')} className='size-3.5' /> : <CircleAlert aria-hidden='true' />}
                </Button>
            </div>
        )
    }

    if (accounts.length === 0) {
        return (
            <div className={cn('flex justify-center py-2', SIDEBAR_RAIL_WIDTH_CLASS)}>
                <Button variant='ghost' size='icon-sm' asChild>
                    <Link href='/mail/settings' aria-label={t('mail.addAccount')} title={t('mail.addAccount')}>
                        <Plus aria-hidden='true' />
                    </Link>
                </Button>
            </div>
        )
    }

    return (
        <div className='flex flex-col'>
            <div role='group' aria-label={t('mail.accounts')} className='flex flex-col'>
                {accounts.map((account) => {
                    const unreadCount = countUnread(foldersByAccount[account.id] ?? [])
                    const isCurrent = account.id === currentAccountId

                    return (
                        <button
                            key={account.id}
                            type='button'
                            title={account.email}
                            aria-label={t('mail.collapsedAccountLabel', { email: account.email, count: unreadCount })}
                            aria-current={isCurrent ? 'true' : undefined}
                            onClick={() => onAccountSwitch(account.id)}
                            className={cn(
                                'flex h-9 w-full items-center transition-colors focus-visible:-outline-offset-1',
                                isCurrent ? 'bg-sidebar-accent' : 'hover:bg-sidebar-accent/70',
                            )}>
                            <span className={cn('relative flex h-full items-center justify-center', SIDEBAR_RAIL_WIDTH_CLASS)}>
                                <UserAvatar name={account.displayName ?? account.email} avatarUrl={null} size={24} />
                                {unreadCount > 0 && (
                                    <span
                                        aria-hidden='true'
                                        className='absolute inset-e-1 top-0.5 rounded-[var(--sp-radius-control)] bg-foreground px-0.5 py-px font-mono text-3xs leading-none tabular-nums text-background'>
                                        {formatUnreadBadge(unreadCount)}
                                    </span>
                                )}
                            </span>
                        </button>
                    )
                })}
            </div>
            {currentAccount && (
                <>
                    <Separator className='bg-sidebar-border' />
                    <div role='group' aria-label={currentAccount.email} className='flex flex-col'>
                        {firstFolder && renderFolderItem(firstFolder)}
                        {renderStarredItem(currentAccount.id)}
                        {restFolders.map(renderFolderItem)}
                    </div>
                </>
            )}
        </div>
    )
}
