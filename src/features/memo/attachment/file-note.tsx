'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { cn } from '@sharpening/core/lib/cn'
import type { MemoFileState } from '@entities/memo/sync/file-store'
import { useMemoState, useMemoStore } from '@features/memo/memo-store/use-memo-store'

type FileNoteProps = { fileId: string; file: MemoFileState; className?: string }

const REFUSAL_KEYS = {
    DRIVE_QUOTA_EXCEEDED: 'fileRefusedFull',
    DRIVE_FILE_TOO_LARGE: 'fileRefusedLarge',
    DRIVE_INVALID_MIME_TYPE: 'fileRefusedKind',
    DRIVE_BLOCKED_EXTENSION: 'fileRefusedKind',
} as const

const isKnownRefusal = (code: string): code is keyof typeof REFUSAL_KEYS => code in REFUSAL_KEYS

/** Says where a file is while the hub does not have it, or why it cannot be shown. Nothing for one that is there. */
export const FileNote: FC<FileNoteProps> = ({ fileId, file: { status, percent, refusal }, className }) => {
    const t = useTranslations('memo')
    const { files } = useMemoStore()
    const { connection } = useMemoState()

    const getText = () => {
        switch (status) {
            case 'waiting':
                return t(connection === 'online' ? 'fileWaiting' : 'fileWaitingOffline')
            case 'sending':
                return t('fileSending', { percent })
            case 'arriving':
                return t('fileArriving')
            case 'gone':
                return t('fileGone')
            case 'failed':
                return t('fileFailed')
            case 'refused':
                return t(refusal !== null && isKnownRefusal(refusal) ? REFUSAL_KEYS[refusal] : 'fileRefused')
            default:
                return null
        }
    }
    const text = getText()
    if (text === null) return null

    const canRetry = status === 'refused' || status === 'failed'

    return (
        <span
            role={canRetry ? 'alert' : 'status'}
            data-slot='file-note'
            className={cn('flex min-w-0 items-center gap-2 text-2xs leading-4 text-muted-foreground tabular-nums', className)}>
            <span className={cn('min-w-0 wrap-anywhere', status === 'refused' && 'text-destructive')}>{text}</span>
            {canRetry ? (
                <Button
                    type='button'
                    size='xs'
                    variant='outline'
                    onClick={() => void (status === 'refused' ? files.retry(fileId) : files.reload(fileId))}>
                    {t('retry')}
                </Button>
            ) : null}
        </span>
    )
}
