'use client'

import { AtSign, RotateCw, SquarePen, Trash2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, useState } from 'react'
import { Avatar, AvatarFallback } from '@sharpening/core/components/avatar'
import { Badge } from '@sharpening/core/components/badge'
import { Button } from '@sharpening/core/components/button'
import { Empty } from '@sharpening/core/components/empty'
import { Skeleton } from '@sharpening/core/components/skeleton'
import type { MailboxAccount } from '@entities/mailbox/mailbox.schema'
import { AccountReorderHandle } from '@features/mail/account-reorder/account-reorder-handle'
import { MailLoadError } from '@shared/mail/ui/mail-load-error'
import { SortableList } from '@shared/mail/ui/sortable-list'
import { BusyButton } from '@shared/ui/busy-button'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'
import { LoadingRegion } from '@shared/ui/loading-region'
import { useAccountReorder } from '@widgets/mail/account-reorder/use-account-reorder'

const SKELETON_ROW_COUNT = 2
const PROVIDER_INITIAL: Record<MailboxAccount['provider'], string> = { gmail: 'G', naver: 'N', daum: 'D', imap: 'IM' }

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
    const { reorder, announcements } = useAccountReorder(accounts)

    const formatSyncTime = (lastSyncAt: string | null) =>
        lastSyncAt ? t('sync.lastSynced', { time: new Date(lastSyncAt).toLocaleString() }) : t('sync.notSynced')

    const getStatusBadge = (lastSyncStatus: string | null) => {
        if (lastSyncStatus === 'error') return { label: t('settings.statusError'), variant: 'destructive' as const }
        if (lastSyncStatus === 'success') return { label: t('settings.statusSynced'), variant: 'success' as const }
        return { label: t('settings.statusNotSynced'), variant: 'outline' as const }
    }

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
            return <Empty title={t('settings.noAccounts')} icon={<AtSign aria-hidden='true' className='size-6' />} className='flex-1' />
        }

        return (
            <SortableList
                as='ul'
                label={t('settings.connectedAccounts')}
                items={accounts}
                onReorder={reorder}
                announcements={announcements}
                renderItem={(account, { itemProps, handleProps }) => {
                    const status = getStatusBadge(account.lastSyncStatus)
                    const syncLabel = formatSyncTime(account.lastSyncAt)

                    return (
                        <li
                            {...itemProps}
                            className='flex min-h-14 items-stretch border-b border-border bg-card last:border-b-0 data-[dragging=true]:bg-muted'>
                            <AccountReorderHandle
                                account={account}
                                handleProps={handleProps}
                                className='h-auto w-9 shrink-0 self-stretch border-e border-border'
                            />
                            <div className='@container flex min-w-0 flex-1'>
                                <div className='flex min-w-0 flex-1 flex-col gap-2 px-3 py-2.5 @xl:flex-row @xl:items-center @xl:justify-between @xl:gap-3'>
                                    <div className='flex min-w-0 items-center gap-3'>
                                        <Avatar>
                                            <AvatarFallback>{PROVIDER_INITIAL[account.provider]}</AvatarFallback>
                                        </Avatar>
                                        <div className='flex min-w-0 flex-col gap-1'>
                                            <div className='flex min-w-0 items-center gap-1.5'>
                                                <span className='min-w-0 truncate text-xs font-medium'>{account.displayName ?? account.email}</span>
                                                <Badge variant='outline' className='shrink-0 font-mono'>
                                                    {account.provider}
                                                </Badge>
                                                <Badge variant={status.variant} className='shrink-0'>
                                                    {status.label}
                                                </Badge>
                                            </div>
                                            <p className='truncate text-2xs text-muted-foreground tabular-nums'>
                                                {account.displayName ? `${account.email} · ${syncLabel}` : syncLabel}
                                            </p>
                                        </div>
                                    </div>
                                    <div className='flex shrink-0 flex-wrap items-center gap-1.5 pointer-coarse:gap-4'>
                                        {account.lastSyncStatus === 'error' ? (
                                            <BusyButton
                                                type='button'
                                                variant='outline'
                                                isBusy={isRunning(account.id, 'sync')}
                                                busyLabel={t('common.loading')}
                                                icon={<RotateCw aria-hidden='true' />}
                                                onClick={() => onRetrySync(account.id)}>
                                                {t('settings.retrySync')}
                                            </BusyButton>
                                        ) : null}
                                        <BusyButton
                                            type='button'
                                            variant='outline'
                                            isBusy={isRunning(account.id, 'test')}
                                            busyLabel={t('common.loading')}
                                            onClick={() => onTest(account.id)}>
                                            {t('common.testConnection')}
                                        </BusyButton>
                                        <Button
                                            type='button'
                                            variant='ghost'
                                            size='icon-sm'
                                            aria-label={t('settings.editAccount')}
                                            onClick={() => onOpenEdit(account)}>
                                            <SquarePen aria-hidden='true' />
                                        </Button>
                                        <BusyButton
                                            type='button'
                                            variant='ghost'
                                            size='icon-sm'
                                            aria-label={t('common.delete')}
                                            isBusy={isRunning(account.id, 'delete')}
                                            busyLabel={t('common.loading')}
                                            icon={<Trash2 aria-hidden='true' />}
                                            onClick={() => setDeleteTargetId(account.id)}
                                            className='text-destructive hover:bg-destructive/10 hover:text-destructive'
                                        />
                                    </div>
                                </div>
                            </div>
                        </li>
                    )
                }}
            />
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
                cancelLabel={t('common.cancel')}
                confirmLabel={t('common.delete')}
                onConfirm={handleConfirmDelete}
            />
        </>
    )
}
