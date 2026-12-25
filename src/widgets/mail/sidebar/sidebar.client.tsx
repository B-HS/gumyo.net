'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { useRef, useState, type FC } from 'react'
import { Sidebar as SidebarFrame } from '@sharpening/core/components/sidebar'
import { mailboxAccountsQueryOptions } from '@entities/mailbox/mailbox-account.query'
import { useMailboxFolderMap } from '@entities/mailbox/mailbox-folder.query'
import { useMarkAllMessagesRead } from '@entities/mailbox/mailbox-message.mutation'
import type { MailboxFolder } from '@entities/mailbox/mailbox.schema'
import type { MarkAllMessagesReadParams } from '@entities/mailbox/mailbox.type'
import { AccountRail } from '@features/mail/account-rail/account-rail'
import { AccountReorderHandle } from '@features/mail/account-reorder/account-reorder-handle'
import { AccountReorderList } from '@features/mail/account-tree/account-reorder-list'
import { AccountTreeNav } from '@features/mail/account-tree/account-tree-nav'
import { SidebarFooterCells } from '@features/mail/sidebar-footer/sidebar-footer-cells'
import { useSidebarCollapsed } from '@features/mail/sidebar-footer/use-sidebar-collapsed'
import { SidebarSheet } from '@features/mail/sidebar-sheet/sidebar-sheet'
import { useIsCompact } from '@shared/mail/hooks/use-is-compact'
import { MailLoadError } from '@shared/mail/ui/mail-load-error'
import { ScrollThumb } from '@shared/mail/ui/scroll-thumb'
import { useAccountReorder } from '@widgets/mail/account-reorder/use-account-reorder'

const MIN_REORDERABLE_ACCOUNT_COUNT = 2

export type SidebarProps = {
    selectedFolderId: number | undefined
    starredAccountId: number | undefined
    onFolderSelect: (folder: MailboxFolder) => void
    onStarredSelect: (accountId: number) => void
    onSync: (accountId: number) => void
    onHistoricalSync: (accountId: number) => void
    syncingAccountIds: Set<number>
    isCollapsed?: boolean
    onToggle?: () => void
    isMobileOpen?: boolean
    onMobileOpenChange?: (open: boolean) => void
    selectedAccountId?: number
    onAccountSwitch?: (accountId: number) => void
}

export const Sidebar: FC<SidebarProps> = ({
    selectedFolderId,
    starredAccountId,
    onFolderSelect,
    onStarredSelect,
    onSync,
    onHistoricalSync,
    syncingAccountIds,
    isCollapsed,
    onToggle,
    isMobileOpen,
    onMobileOpenChange,
    selectedAccountId,
    onAccountSwitch,
}) => {
    const scrollRef = useRef<HTMLDivElement>(null)
    const [isReordering, setIsReordering] = useState(false)
    const [isMobileOpenState, setIsMobileOpenState] = useState(false)
    const [accountOpenState, setAccountOpenState] = useState<Record<number, boolean>>({})
    const t = useTranslations('mail')
    const isCompact = useIsCompact()
    const storedCollapse = useSidebarCollapsed()
    const accountsQuery = useQuery(mailboxAccountsQueryOptions())
    const accounts = accountsQuery.data ?? []
    const foldersQuery = useMailboxFolderMap(accounts.map((account) => account.id))
    const foldersByAccount = foldersQuery.data
    const markAllRead = useMarkAllMessagesRead()
    const { reorder, moveUp, moveDown, canMoveUp, canMoveDown, announcements } = useAccountReorder(accounts)

    const isSidebarCollapsed = isCollapsed ?? storedCollapse.isCollapsed
    const isSheetOpen = isCompact && (isMobileOpen ?? isMobileOpenState)
    const isLoading = accountsQuery.isLoading || foldersQuery.isLoading
    const hasAccountsFailed = !isLoading && accountsQuery.isError && accountsQuery.data === undefined
    const hasFoldersFailed = !isLoading && foldersQuery.isError
    const canReorder = accounts.length >= MIN_REORDERABLE_ACCOUNT_COUNT
    const isReorderingActive = isReordering && canReorder && !isLoading && !hasAccountsFailed
    const folderOwnerAccountId = accounts.find((account) => (foldersByAccount[account.id] ?? []).some((folder) => folder.id === selectedFolderId))?.id
    const currentAccountId = selectedAccountId ?? starredAccountId ?? folderOwnerAccountId ?? accounts[0]?.id

    const handleMarkAllRead = (params: MarkAllMessagesReadParams) => markAllRead.mutate(params)

    const handleToggleAccount = (accountId: number) => {
        setAccountOpenState((prev) => ({ ...prev, [accountId]: !(prev[accountId] ?? true) }))
    }

    const handleMobileOpenChange = (open: boolean) => {
        setIsMobileOpenState(open)
        onMobileOpenChange?.(open)
    }

    const handleSidebarToggle = () => {
        if (isCompact) {
            handleMobileOpenChange(!isSheetOpen)
            return
        }
        if (isCollapsed === undefined) storedCollapse.setIsCollapsed(!isSidebarCollapsed)
        onToggle?.()
    }

    const handleAccountSwitch = (accountId: number) => {
        if (onAccountSwitch) {
            onAccountSwitch(accountId)
            return
        }
        const inbox = (foldersByAccount[accountId] ?? []).find((folder) => folder.type === 'inbox')
        if (inbox) {
            onFolderSelect(inbox)
            return
        }
        onStarredSelect(accountId)
    }

    const renderFooter = (isFooterCollapsed: boolean) => (
        <SidebarFooterCells
            isCollapsed={isFooterCollapsed}
            isReordering={isReorderingActive}
            onReorderingChange={setIsReordering}
            canReorder={canReorder}
        />
    )

    const renderExpandedNav = (onAfterSelect?: () => void) => {
        if (hasAccountsFailed) {
            return <MailLoadError title={t('accountsLoadError')} onRetry={() => accountsQuery.refetch()} isRetrying={accountsQuery.isRefetching} />
        }

        if (isReorderingActive) {
            return (
                <AccountReorderList
                    accounts={accounts}
                    foldersByAccount={foldersByAccount}
                    syncingAccountIds={syncingAccountIds}
                    onReorder={reorder}
                    announcements={announcements}
                    renderHandle={(account, handleProps) => (
                        <AccountReorderHandle
                            account={account}
                            handleProps={handleProps}
                            className='w-8 border-e border-sidebar-border hover:bg-sidebar-accent/70 pointer-coarse:w-11'
                        />
                    )}
                    onSync={onSync}
                    onHistoricalSync={onHistoricalSync}
                    onMarkAllRead={(accountId) => handleMarkAllRead({ accountId })}
                    onMoveUp={moveUp}
                    onMoveDown={moveDown}
                    canMoveUp={canMoveUp}
                    canMoveDown={canMoveDown}
                />
            )
        }

        return (
            <>
                {hasFoldersFailed && (
                    <MailLoadError
                        title={t('foldersLoadError')}
                        onRetry={() => foldersQuery.refetch()}
                        isRetrying={foldersQuery.isRefetching}
                        className='border-b border-sidebar-border'
                    />
                )}
                <AccountTreeNav
                    accounts={accounts}
                    foldersByAccount={foldersByAccount}
                    selectedFolderId={selectedFolderId}
                    starredAccountId={starredAccountId}
                    onFolderSelect={(folder) => {
                        onFolderSelect(folder)
                        onAfterSelect?.()
                    }}
                    onStarredSelect={(accountId) => {
                        onStarredSelect(accountId)
                        onAfterSelect?.()
                    }}
                    onSync={onSync}
                    onHistoricalSync={onHistoricalSync}
                    onMarkAllRead={handleMarkAllRead}
                    isLoading={isLoading}
                    syncingAccountIds={syncingAccountIds}
                    openState={accountOpenState}
                    onToggleAccount={handleToggleAccount}
                    onMoveUp={canReorder ? moveUp : undefined}
                    onMoveDown={canReorder ? moveDown : undefined}
                    canMoveUp={canMoveUp}
                    canMoveDown={canMoveDown}
                />
            </>
        )
    }

    const renderDesktopNav = () => {
        if (isCompact) return null
        if (!isSidebarCollapsed) return renderExpandedNav()

        return (
            <AccountRail
                accounts={accounts}
                foldersByAccount={foldersByAccount}
                currentAccountId={currentAccountId}
                selectedFolderId={selectedFolderId}
                starredAccountId={starredAccountId}
                onAccountSwitch={handleAccountSwitch}
                onFolderSelect={onFolderSelect}
                onStarredSelect={onStarredSelect}
                isLoading={isLoading}
                isError={hasAccountsFailed}
                isRetrying={accountsQuery.isRefetching}
                onRetry={() => accountsQuery.refetch()}
            />
        )
    }

    return (
        <>
            <SidebarFrame
                isCollapsed={isSidebarCollapsed}
                onToggle={handleSidebarToggle}
                hasKeyboardShortcut
                brand={t('accounts')}
                footer={renderFooter(isSidebarCollapsed)}
                className='md:hidden lg:flex'>
                <div className='relative min-h-0 flex-1'>
                    <div ref={scrollRef} className='relative h-full overflow-x-hidden overflow-y-auto scrollbar-none'>
                        {renderDesktopNav()}
                    </div>
                    <ScrollThumb containerRef={scrollRef} />
                </div>
            </SidebarFrame>
            <SidebarSheet open={isSheetOpen} onOpenChange={handleMobileOpenChange} footer={renderFooter(false)}>
                {renderExpandedNav(() => handleMobileOpenChange(false))}
            </SidebarSheet>
        </>
    )
}
