'use client'

import { useId } from 'react'
import { CheckCircleIcon, WarningCircleIcon, XCircleIcon, XIcon } from '@phosphor-icons/react'
import { Button } from '@sharpening/core/components/button'
import { Progress } from '@sharpening/core/components/progress'
import { Spinner } from '@sharpening/core/components/spinner'
import { VirtualScroll } from '@sharpening/core/components/virtual-scroll'
import { useT } from '@shared/provider/i18n-provider'
import { useStorageStore } from '@shared/store/storage-store'
import { cn } from '@shared/util/utils'

type UploadItem = ReturnType<typeof useStorageStore.getState>['uploadQueue'][number]

const STATUS_ICON_CLASS = 'size-3.5 shrink-0'
const STATUS_TEXT_CLASS = 'flex shrink-0 items-center pe-3 text-2xs'

const TransferPanel = () => {
    const { uploadQueue, removeUpload, clearCompletedUploads, deleteProgress } = useStorageStore()
    const { t } = useT()
    const deleteLabelId = useId()

    if (uploadQueue.length === 0 && deleteProgress === null) return null

    const hasCompleted = uploadQueue.some((item) => item.status === 'done')
    const finishedUploadCount = uploadQueue.filter((item) => item.status === 'done' || item.status === 'error').length
    const failedUploadCount = uploadQueue.filter((item) => item.status === 'error').length
    const isDeleteDone = deleteProgress !== null && deleteProgress.current === deleteProgress.total
    const hasDeleteFailure = isDeleteDone && deleteProgress.failed > 0

    const getDeleteLabel = () => {
        if (deleteProgress === null) return ''
        if (!isDeleteDone) return t.deleting(deleteProgress.current, deleteProgress.total)
        if (hasDeleteFailure) return t.deletePartialFail(deleteProgress.failed, deleteProgress.total)
        return t.deleteSuccess
    }

    const renderDeleteIcon = () => {
        if (!isDeleteDone) return <Spinner aria-hidden='true' label={t.loading} className={STATUS_ICON_CLASS} />
        if (hasDeleteFailure) return <WarningCircleIcon aria-hidden='true' className={cn(STATUS_ICON_CLASS, 'text-destructive')} />
        return <CheckCircleIcon aria-hidden='true' className={cn(STATUS_ICON_CLASS, 'text-success')} />
    }

    const renderUploadIcon = (item: UploadItem) => {
        if (item.status === 'uploading') return <Spinner aria-hidden='true' label={t.loading} className={STATUS_ICON_CLASS} />
        if (item.status === 'done') return <CheckCircleIcon aria-hidden='true' className={cn(STATUS_ICON_CLASS, 'text-success')} />
        if (item.status === 'error') return <XCircleIcon aria-hidden='true' className={cn(STATUS_ICON_CLASS, 'text-destructive')} />
        return null
    }

    const renderUploadStatus = (item: UploadItem) => {
        if (item.status === 'pending') return <span className={cn(STATUS_TEXT_CLASS, 'text-muted-foreground')}>{t.uploadPending}</span>
        if (item.status === 'uploading') {
            return <span className={cn(STATUS_TEXT_CLASS, 'font-mono text-muted-foreground tabular-nums')}>{`${item.progress}%`}</span>
        }
        if (item.status === 'error') return <span className={cn(STATUS_TEXT_CLASS, 'text-destructive')}>{t.uploadFailedStatus}</span>
        return null
    }

    return (
        <div className='flex shrink-0 flex-col border-b border-border bg-background'>
            {deleteProgress && (
                <div className='flex flex-col'>
                    <div className='flex h-9 items-center gap-2 px-3'>
                        {renderDeleteIcon()}
                        <span id={deleteLabelId} role='status' className='min-w-0 flex-1 truncate text-xs leading-normal tabular-nums'>
                            {getDeleteLabel()}
                        </span>
                    </div>
                    {!isDeleteDone && (
                        <Progress
                            value={deleteProgress.current}
                            max={deleteProgress.total}
                            aria-labelledby={deleteLabelId}
                            className='h-1 [&>[data-slot=progress-indicator]]:bg-destructive'
                        />
                    )}
                </div>
            )}
            {uploadQueue.length > 0 && (
                <div className={cn('flex flex-col', deleteProgress && 'border-t border-border')}>
                    <div className='flex h-9 items-stretch'>
                        <span role='status' className='flex min-w-0 flex-1 items-center ps-3 text-xs font-medium tabular-nums'>
                            {t.uploadSummary(finishedUploadCount, uploadQueue.length, failedUploadCount)}
                        </span>
                        {hasCompleted && (
                            <Button type='button' variant='ghost' size='bar-sm' onClick={clearCompletedUploads} className='border-s border-border'>
                                {t.clearCompleted}
                            </Button>
                        )}
                    </div>
                    <VirtualScroll mode='container' className='border-t border-border' viewportClassName='max-h-[9.25rem]'>
                        <ul>
                            {uploadQueue.map((item) => (
                                <li key={item.id} className='flex flex-col border-b border-border last:border-b-0'>
                                    <div className='flex h-9 items-stretch'>
                                        <span className='flex w-8 shrink-0 items-center justify-center'>{renderUploadIcon(item)}</span>
                                        <span className='flex min-w-0 flex-1 items-center pe-3 text-xs'>
                                            <span className='truncate leading-normal'>{item.fileName}</span>
                                        </span>
                                        {renderUploadStatus(item)}
                                        {(item.status === 'done' || item.status === 'error') && (
                                            <Button
                                                type='button'
                                                variant='ghost'
                                                size='bar-icon'
                                                aria-label={t.removeUploadItem(item.fileName)}
                                                onClick={() => removeUpload(item.id)}
                                                className='border-s border-border'>
                                                <XIcon aria-hidden='true' />
                                            </Button>
                                        )}
                                    </div>
                                    {item.status === 'uploading' && <Progress value={item.progress} aria-label={item.fileName} className='h-1' />}
                                </li>
                            ))}
                        </ul>
                    </VirtualScroll>
                </div>
            )}
        </div>
    )
}

export { TransferPanel }
