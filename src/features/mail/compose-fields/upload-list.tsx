'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Attachment } from '@sharpening/core/components/attachment'
import { Spinner } from '@sharpening/core/components/spinner'
import type { MailboxUpload } from '@entities/mailbox/mailbox.schema'
import { formatFileSize } from '@shared/lib/format-file-size'

export type UploadListProps = {
    attachments: MailboxUpload[]
    isUploading: boolean
    onRemove: (id: number) => void
}

export const UploadList: FC<UploadListProps> = ({ attachments, isUploading, onRemove }) => {
    const t = useTranslations('mail')

    if (attachments.length === 0 && !isUploading) return null

    return (
        <div className='flex shrink-0 flex-wrap items-center gap-1.5 border-t border-border px-4 py-2 pointer-coarse:gap-y-4'>
            {attachments.map((file) => (
                <Attachment
                    key={file.id}
                    name={file.filename}
                    sizeLabel={formatFileSize(file.sizeBytes)}
                    mime={file.mimeType}
                    onRemove={() => onRemove(file.id)}
                    className='max-w-56'
                />
            ))}
            {isUploading && (
                <span
                    role='status'
                    className='inline-flex h-7 items-center gap-1.5 rounded-[var(--sp-radius-control)] border border-border bg-card px-2.5 text-xs leading-none text-muted-foreground'>
                    <Spinner aria-hidden='true' className='size-3.5' />
                    {t('uploading')}
                </span>
            )}
        </div>
    )
}
