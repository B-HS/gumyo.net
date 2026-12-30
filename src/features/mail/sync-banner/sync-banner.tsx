'use client'

import { CircleAlert } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { Progress } from '@sharpening/core/components/progress'
import { Spinner } from '@sharpening/core/components/spinner'
import { cn } from '@sharpening/core/lib/cn'
import type { HistoricalSyncError, HistoricalSyncState } from '@entities/mailbox/use-mailbox-historical-sync'
import { useMailErrorMessage } from '@shared/mail/hooks/use-mail-error-message'
import { formatCount } from '@shared/ui/format-count'

const MAX_PERCENT = 100

export type SyncBannerProps = {
    state: HistoricalSyncState
    progress: { synced: number; totalEstimate: number }
    error: HistoricalSyncError | null
    isSyncNeeded: boolean
    onStart: () => void
}

/** Strip above the mail list with the progress of fetching older messages. It is empty when there is nothing to fetch. */
export const SyncBanner: FC<SyncBannerProps> = ({ state, progress, error, isSyncNeeded, onStart }) => {
    const t = useTranslations()
    const getMailErrorMessage = useMailErrorMessage()

    if (state === 'completed' || (!isSyncNeeded && state === 'idle')) return null

    const percent = progress.totalEstimate > 0 ? Math.min(MAX_PERCENT, Math.round((progress.synced / progress.totalEstimate) * MAX_PERCENT)) : 0
    const isError = state === 'error'
    const isSyncing = state === 'syncing'
    const hasProgressBar = isSyncing && progress.totalEstimate > 0
    const hasAction = isError || (state === 'idle' && isSyncNeeded)

    const getErrorLabel = () => {
        if (error?.code === 'stalled') return t('sync.stalled')
        if (error?.code === 'batch-limit') return t('sync.batchLimit')
        if (error?.code === 'failed' && error.reason) return getMailErrorMessage(error.reason) ?? t('sync.failed')
        return t('sync.failed')
    }

    const getProgressLabel = () => {
        if (isError) return getErrorLabel()
        if (state === 'idle') return t('sync.initialSync')
        if (progress.totalEstimate > 0) {
            return t('sync.progressText', {
                synced: formatCount(progress.synced),
                total: formatCount(progress.totalEstimate),
                percent,
            })
        }
        if (progress.synced > 0) return t('sync.syncingCount', { count: formatCount(progress.synced) })
        return t('sync.syncing')
    }

    return (
        <div
            role='status'
            aria-live='polite'
            className={cn('flex shrink-0 flex-col border-b border-border bg-background', isError && 'border-s-4 border-s-destructive')}>
            <div className='flex min-h-9 items-center gap-2 ps-3 pe-2'>
                {isSyncing && <Spinner aria-hidden='true' label={t('common.loading')} className='size-3.5 shrink-0' />}
                {isError && <CircleAlert aria-hidden='true' className='size-3.5 shrink-0 text-destructive' />}
                <span className={cn('min-w-0 flex-1 py-2 text-xs tabular-nums', isError ? 'text-foreground' : 'text-muted-foreground')}>
                    {getProgressLabel()}
                </span>
                {hasAction && (
                    <Button variant='outline' size='xs' className='shrink-0' onClick={onStart}>
                        {isError ? t('sync.retry') : t('sync.startSync')}
                    </Button>
                )}
            </div>
            {hasProgressBar && <Progress value={percent} aria-label={t('sync.syncingPercent', { percent })} className='h-1' />}
        </div>
    )
}
