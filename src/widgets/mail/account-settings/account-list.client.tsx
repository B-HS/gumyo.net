'use client'

import { AtSign } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, useState } from 'react'
import { Skeleton } from '@sharpening/core/components/skeleton'
import type { MailboxAccount } from '@entities/mailbox/mailbox.schema'
import { SortableRows } from '@features/sortable-rows/sortable-rows'
import { MailLoadError } from '@shared/mail/ui/mail-load-error'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'
import { EmptyState } from '@shared/ui/empty-state'
import { LoadingRegion } from '@shared/ui/loading-region'
import { useAccountReorder } from '@widgets/mail/account-reorder/use-account-reorder'
import { AccountListRow } from '@widgets/mail/account-settings/account-list-row.client'

const SKELETON_ROW_COUNT = 2

export type AccountAction = { accountId: number; type: 'test' | 'delete' | 'sync' }

export type AccountListProps = {
    accounts: MailboxAccount[]
    isLoading: boolean
    isError?: boolean
    isRetryingLoad?: boolean
    onRetryLoad: () => void
    onOpenEdit: (account: MailboxAccount) => void
    onDelete: (accountId: number) => void
    onTest: (accountId: number) => void
    onRetrySync: (accountId: number) => void
    runningActions: AccountAction[]
}

export const AccountList: FC<AccountListProps> = ({
    accounts,
    isLoading,
    isError = false,
    isRetryingLoad = false,
    onRetryLoad,
    onOpenEdit,
    onDelete,
    onTest,
    onRetrySync,
    runningActions,
}) => {
    const [deleteTargetId, setDeleteTargetId] = useState<number | null>(null)

    const t = useTranslations()
    const { orderedAccounts, sortableProps } = useAccountReorder(accounts)

    const isRunning = (accountId: number, type: AccountAction['type']) =>
        runningActions.some((action) => action.accountId === accountId && action.type === type)

    const handleConfirmDelete = () => {
        if (deleteTargetId !== null) onDelete(deleteTargetId)
    }

    const renderAccounts = () => {
        if (isLoading) {
            return (
                <LoadingRegion label={t('common.loading')}>
                    {Array.from({ length: SKELETON_ROW_COUNT }, (_, index) => (
                        <div key={index} className='flex min-h-14 items-stretch border-b border-border last:border-b-0'>
                            <div className='w-9 shrink-0 border-e border-border' />
                            <div className='flex min-w-0 flex-1 items-center justify-between gap-3 px-3 py-2.5'>
                                <div className='flex min-w-0 items-center gap-3'>
                                    <Skeleton className='size-8 shrink-0 rounded-[var(--sp-radius-control)]' />
                                    <div className='flex flex-col gap-1.5'>
                                        <Skeleton className='h-3 w-40' />
                                        <Skeleton className='h-2.5 w-28' />
                                    </div>
                                </div>
                                <div className='hidden shrink-0 items-center gap-1.5 sm:flex'>
                                    <Skeleton className='h-7 w-24 rounded-[var(--sp-radius-control)]' />
                                    <Skeleton className='size-7 rounded-[var(--sp-radius-control)]' />
                                    <Skeleton className='size-7 rounded-[var(--sp-radius-control)]' />
                                </div>
                            </div>
                        </div>
                    ))}
                </LoadingRegion>
            )
        }

        if (isError) return <MailLoadError title={t('mail.accountsLoadError')} onRetry={onRetryLoad} isRetrying={isRetryingLoad} />

        if (accounts.length === 0) {
            return <EmptyState icon={<AtSign />} title={t('settings.noAccounts')} />
        }

        return (
            <SortableRows {...sortableProps}>
                <ul aria-label={t('settings.connectedAccounts')}>
                    {orderedAccounts.map((account) => (
                        <AccountListRow
                            key={account.id}
                            account={account}
                            isTesting={isRunning(account.id, 'test')}
                            isDeleting={isRunning(account.id, 'delete')}
                            isSyncing={isRunning(account.id, 'sync')}
                            onOpenEdit={() => onOpenEdit(account)}
                            onDelete={() => setDeleteTargetId(account.id)}
                            onTest={() => onTest(account.id)}
                            onRetrySync={() => onRetrySync(account.id)}
                        />
                    ))}
                </ul>
            </SortableRows>
        )
    }

    return (
        <>
            {renderAccounts()}
            <ConfirmDialog
                open={deleteTargetId !== null}
                onOpenChange={(open) => !open && setDeleteTargetId(null)}
                title={t('settings.deleteAccountTitle')}
                description={t('settings.deleteAccountConfirm')}
                cancelLabel={t('ui.cancel')}
                confirmLabel={t('common.delete')}
                onConfirm={handleConfirmDelete}
            />
        </>
    )
}
