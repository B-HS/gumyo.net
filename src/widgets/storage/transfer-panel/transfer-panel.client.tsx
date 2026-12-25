'use client'

import { useTranslations } from 'next-intl'
import { type FC, useRef } from 'react'
import { VirtualScroll } from '@sharpening/core/components/virtual-scroll'
import { findDriveRoot } from '@features/storage/item-press/focus-item'
import { useStorageStore } from '@features/storage/store/storage-store'
import { DeleteProgressRow } from '@features/storage/transfer-row/delete-progress-row'
import { UploadRow } from '@features/storage/transfer-row/upload-row'
import { BarButton } from '@shared/ui/bar-button'
import { RatioText } from '@shared/ui/ratio-text'
import { useFocusHandoff } from '@shared/ui/use-focus-handoff'

export const TransferPanel: FC = () => {
    const listRef = useRef<HTMLUListElement>(null)
    const uploads = useStorageStore((state) => state.uploads)
    const deleteProgress = useStorageStore((state) => state.deleteProgress)
    const removeUpload = useStorageStore((state) => state.removeUpload)
    const clearDoneUploads = useStorageStore((state) => state.clearDoneUploads)
    const t = useTranslations()
    const clearButtonRef = useFocusHandoff(() => () => listRef.current?.querySelector('button') ?? findDriveRoot())

    const doneCount = uploads.filter(({ status }) => status === 'done').length
    const failedCount = uploads.filter(({ status }) => status === 'error').length

    return (
        <>
            {deleteProgress && <DeleteProgressRow progress={deleteProgress} />}
            {uploads.length > 0 && (
                <section aria-label={t('transferList')} className='flex shrink-0 flex-col border-b border-border bg-card'>
                    <div className='flex h-9 shrink-0 items-stretch border-b border-border'>
                        <p role='status' className='flex min-w-0 flex-1 items-center gap-2.5 px-3.5 text-xs leading-normal font-semibold'>
                            {t('upload')}
                            <RatioText value={doneCount + failedCount} total={uploads.length} className='font-normal' />
                            {failedCount > 0 && (
                                <span className='shrink-0 text-2xs leading-4 font-normal text-destructive'>
                                    {t.rich('uploadFailedCount', {
                                        count: failedCount,
                                        num: (chunks) => <span className='font-mono tabular-nums'>{chunks}</span>,
                                    })}
                                </span>
                            )}
                        </p>
                        {doneCount > 0 && <BarButton ref={clearButtonRef} label={t('clearCompleted')} onClick={clearDoneUploads} />}
                    </div>
                    <VirtualScroll mode='container' viewportClassName='max-h-36'>
                        <ul ref={listRef}>
                            {uploads.map((upload) => (
                                <UploadRow key={upload.id} upload={upload} onRemove={removeUpload} />
                            ))}
                        </ul>
                    </VirtualScroll>
                </section>
            )}
        </>
    )
}
