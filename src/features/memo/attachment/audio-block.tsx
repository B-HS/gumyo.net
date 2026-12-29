'use client'

import { Download, Ellipsis, Mic, Trash2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import type { AttachmentBlockProps } from '@features/memo/attachment/attachment-block.type'
import { FileNote } from '@features/memo/attachment/file-note'
import { useFileActions } from '@features/memo/attachment/use-file-actions'
import { useMemoFile } from '@features/memo/memo-store/use-memo-file'
import { useMemoStore } from '@features/memo/memo-store/use-memo-store'
import { useHasBeenSeen } from '@shared/hooks/use-has-been-seen'
import { ActionMenu } from '@shared/ui/action-menu'

/** A sound in the text with its player. */
export const AudioBlock: FC<AttachmentBlockProps> = ({ fileId, attributes: { caption }, editor, deleteNode }) => {
    const t = useTranslations('memo')
    const { ref, hasBeenSeen } = useHasBeenSeen()
    const { files } = useMemoStore()
    const { download } = useFileActions()
    const file = useMemoFile(fileId, hasBeenSeen)

    const name = (typeof caption === 'string' && caption) || file.info?.name || t('blockCard.audio')
    const items = [
        ...(file.url === null
            ? []
            : [{ key: 'download', label: t('fileDownload'), icon: <Download />, onSelect: () => void download(fileId, file.info?.name ?? name) }]),
        ...(editor.isEditable ? [{ key: 'remove', label: t('remove'), icon: <Trash2 />, isDestructive: true, onSelect: deleteNode }] : []),
    ]

    return (
        <div ref={ref} data-slot='audio-block' className='flex w-full max-w-md flex-col border border-border bg-card'>
            <div className='flex min-h-8 items-center gap-2 ps-3'>
                <Mic aria-hidden='true' className='size-3.5 shrink-0 text-muted-foreground' />
                <span className='min-w-0 flex-1 truncate py-1.5 text-xs leading-5'>{name}</span>
                <ActionMenu
                    trigger={
                        <Button type='button' size='icon-sm' variant='ghost' aria-label={t('fileMenu', { name })} className='print:hidden'>
                            <Ellipsis aria-hidden='true' />
                        </Button>
                    }
                    items={items}
                />
            </div>
            {file.url === null ? null : (
                <audio
                    src={file.url}
                    controls
                    preload='metadata'
                    aria-label={name}
                    onError={() => {
                        if (file.url?.startsWith('blob:') === false) void files.reload(fileId)
                    }}
                    className='h-10 w-full border-t border-border'
                />
            )}
            <FileNote fileId={fileId} file={file} className='border-t border-border px-3 py-1.5' />
        </div>
    )
}
