'use client'

import { Paperclip } from 'lucide-react'
import { useTranslations } from 'next-intl'
import Image from 'next/image'
import type { FC } from 'react'
import type { CommentFile } from '@entities/memo/comment/comment-files'
import { useFileActions } from '@features/memo/attachment/use-file-actions'
import { useMemoFile } from '@features/memo/memo-store/use-memo-file'
import { useHasBeenSeen } from '@shared/hooks/use-has-been-seen'
import { formatFileSize } from '@shared/lib/format-file-size'

const PICTURE_PX = 240
const PICTURE_KINDS: readonly unknown[] = ['image', 'drawing', 'scan']
const PRESS_CLASS = 'outline-none hover:bg-muted/60 focus-visible:ring-1 focus-visible:ring-ring disabled:opacity-60'

const CommentFileItem: FC<{ file: CommentFile }> = ({ file: { id, name } }) => {
    const t = useTranslations('memo')
    const { ref, hasBeenSeen } = useHasBeenSeen()
    const { download } = useFileActions()
    const { info, thumbnail, url, status } = useMemoFile(id, hasBeenSeen)

    const picture = PICTURE_KINDS.includes(info?.kind) ? (thumbnail ?? url) : null
    const size = info?.sizeBytes ?? null

    return (
        <li ref={ref} className='flex min-w-0 max-w-full'>
            <button
                type='button'
                disabled={url === null}
                aria-label={t('comment.fileSave', { name })}
                onClick={() => void download(id, name)}
                className={PRESS_CLASS}>
                {picture === null ? (
                    <span className='flex min-w-0 items-center gap-2 border border-border bg-card px-2 py-1.5 text-start'>
                        <Paperclip aria-hidden='true' className='size-3 shrink-0 text-muted-foreground' />
                        <span className='min-w-0 truncate text-2xs leading-4'>{name}</span>
                        <span className='shrink-0 font-mono text-2xs leading-4 text-muted-foreground tabular-nums'>
                            {status === 'gone' ? t('comment.fileGone') : size === null ? null : formatFileSize(size)}
                        </span>
                    </span>
                ) : (
                    <Image
                        src={picture}
                        alt={name}
                        width={PICTURE_PX}
                        height={PICTURE_PX}
                        unoptimized
                        className='h-auto max-h-40 w-auto max-w-full border border-border object-contain'
                    />
                )}
            </button>
        </li>
    )
}

/** The files of a comment: pictures as they are, and others by their names. A press saves one. */
export const CommentFiles: FC<{ files: readonly CommentFile[] }> = ({ files }) => {
    const t = useTranslations('memo')
    if (files.length === 0) return null

    return (
        <ul aria-label={t('comment.files')} className='flex min-w-0 flex-wrap gap-2 pt-1'>
            {files.map((file) => (
                <CommentFileItem key={file.id} file={file} />
            ))}
        </ul>
    )
}
