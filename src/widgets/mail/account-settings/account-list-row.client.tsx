'use client'

import { RotateCw, SquarePen, Trash2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Avatar, AvatarFallback } from '@sharpening/core/components/avatar'
import { Badge } from '@sharpening/core/components/badge'
import { Button } from '@sharpening/core/components/button'
import { cn } from '@sharpening/core/lib/cn'
import type { MailboxAccount } from '@entities/mailbox/mailbox.schema'
import { SortableHandle } from '@features/sortable-rows/sortable-handle'
import { useSortableRow } from '@features/sortable-rows/use-sortable-row'
import { formatKstDateTime } from '@shared/lib/date'
import { BusyButton } from '@shared/ui/busy-button'

const PROVIDER_INITIAL: Record<MailboxAccount['provider'], string> = { gmail: 'G', naver: 'N', daum: 'D', imap: 'IM' }

type AccountListRowProps = {
    account: MailboxAccount
    isTesting: boolean
    isDeleting: boolean
    isSyncing: boolean
    onOpenEdit: () => void
    onDelete: () => void
    onTest: () => void
    onRetrySync: () => void
}

export const AccountListRow: FC<AccountListRowProps> = ({ account, isTesting, isDeleting, isSyncing, onOpenEdit, onDelete, onTest, onRetrySync }) => {
    const t = useTranslations()
    const { rowProps, handleProps, isDragging } = useSortableRow(String(account.id), t('mail.reorder.role'))

    const name = account.displayName ?? account.email
    const syncLabel = account.lastSyncAt ? t('sync.lastSynced', { time: formatKstDateTime(account.lastSyncAt) }) : t('sync.notSynced')

    const getStatus = () => {
        if (account.lastSyncStatus === 'error') return { label: t('settings.statusError'), variant: 'destructive' as const }
        if (account.lastSyncStatus === 'success') return { label: t('settings.statusSynced'), variant: 'success' as const }
        return { label: t('settings.statusNotSynced'), variant: 'outline' as const }
    }

    const status = getStatus()

    return (
        <li
            {...rowProps}
            className={cn('flex min-h-14 items-stretch border-b border-border bg-card last:border-b-0', isDragging && 'relative z-10 bg-muted')}>
            <SortableHandle
                size='bar-icon'
                label={t('mail.reorder.handle', { name })}
                className='h-auto w-9 shrink-0 self-stretch border-e border-border'
                {...handleProps}
            />
            <div className='@container flex min-w-0 flex-1'>
                <div className='flex min-w-0 flex-1 flex-col gap-2 px-3 py-2.5 @xl:flex-row @xl:items-center @xl:justify-between @xl:gap-3'>
                    <div className='flex min-w-0 items-center gap-3'>
                        <Avatar>
                            <AvatarFallback>{PROVIDER_INITIAL[account.provider]}</AvatarFallback>
                        </Avatar>
                        <div className='flex min-w-0 flex-col gap-1'>
                            <div className='flex min-w-0 items-center gap-1.5'>
                                <span className='min-w-0 truncate text-xs font-medium'>{name}</span>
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
                                isBusy={isSyncing}
                                busyLabel={t('common.loading')}
                                icon={<RotateCw aria-hidden='true' />}
                                onClick={onRetrySync}>
                                {t('settings.retrySync')}
                            </BusyButton>
                        ) : null}
                        <BusyButton type='button' variant='outline' isBusy={isTesting} busyLabel={t('common.loading')} onClick={onTest}>
                            {t('common.testConnection')}
                        </BusyButton>
                        <Button type='button' variant='ghost' size='icon-sm' aria-label={t('settings.editAccount')} onClick={onOpenEdit}>
                            <SquarePen aria-hidden='true' />
                        </Button>
                        <BusyButton
                            type='button'
                            variant='ghost'
                            size='icon-sm'
                            aria-label={t('common.delete')}
                            isBusy={isDeleting}
                            busyLabel={t('common.loading')}
                            icon={<Trash2 aria-hidden='true' />}
                            onClick={onDelete}
                            className='text-destructive hover:bg-destructive/10 hover:text-destructive'
                        />
                    </div>
                </div>
            </div>
        </li>
    )
}
