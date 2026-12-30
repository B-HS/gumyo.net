'use client'

import { Captions, Download, Ellipsis, Mic, PencilLine, Plus, Trash2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, useEffect, useRef, useState } from 'react'
import { Button } from '@sharpening/core/components/button'
import type { AttachmentBlockProps } from '@features/memo/attachment/attachment-block.type'
import { FileNote } from '@features/memo/attachment/file-note'
import { useFileActions } from '@features/memo/attachment/use-file-actions'
import { RecordedTime } from '@features/memo/audio/recorded-time'
import { useRecorder, useRecording } from '@features/memo/audio/recorder-provider'
import { TranscriptView } from '@features/memo/audio/transcript-view'
import { useStartRecording } from '@features/memo/audio/use-start-recording'
import { getBodyOwner } from '@features/memo/body-editor/body-owner'
import { useMemoFile } from '@features/memo/memo-store/use-memo-file'
import { useMemoState, useMemoStore } from '@features/memo/memo-store/use-memo-store'
import { NameDialog } from '@features/name-dialog/name-dialog'
import { useHasBeenSeen } from '@shared/hooks/use-has-been-seen'
import { FILE_NAME_MAX_LENGTH } from '@shared/memo/constants/site'
import { ActionMenu } from '@shared/ui/action-menu'

const MS_PER_SECOND = 1000

/** A sound in the text with its player and what was heard in it. */
export const AudioBlock: FC<AttachmentBlockProps> = ({ fileId, attributes: { caption }, editor, updateAttributes, deleteNode }) => {
    const audioRef = useRef<HTMLAudioElement>(null)
    const [isRenaming, setIsRenaming] = useState(false)
    const recorder = useRecorder()
    const [isMeetingOver] = useState(() => recorder.getFinishedMeeting() === fileId)
    const [isReading, setIsReading] = useState(isMeetingOver)

    const t = useTranslations('memo')
    const { ref, hasBeenSeen } = useHasBeenSeen()
    const { files } = useMemoStore()
    const { pages } = useMemoState()
    const { download, rename } = useFileActions()
    const recording = useRecording()
    const start = useStartRecording()

    const own = recording?.blockFileId === fileId ? recording : null
    /** A new recording has no file yet. */
    const isNew = own !== null && own.earlier === null
    const file = useMemoFile(fileId, hasBeenSeen && !isNew)

    const name = (typeof caption === 'string' && caption) || file.info?.name || t('blockCard.audio')
    const pageId = getBodyOwner(editor)
    const isLocked = (pages.get(pageId)?.encryption ?? null) !== null
    const canGoOn = editor.isEditable && recording === null && file.url !== null && file.status !== 'refused'

    const handleGoOn = () => {
        const durationMs = file.info?.durationMs ?? Math.round((audioRef.current?.duration || 0) * MS_PER_SECOND)
        void start({ pageId, blockFileId: fileId, name, earlier: { fileId, durationMs } })
    }

    const handleSeek = (ms: number) => {
        if (audioRef.current === null) return
        audioRef.current.currentTime = ms / MS_PER_SECOND
        void audioRef.current.play()
    }

    /** The minutes are offered once. */
    useEffect(() => {
        if (isMeetingOver) recorder.forgetFinishedMeeting()
    }, [isMeetingOver, recorder])

    const items = [
        ...(canGoOn ? [{ key: 'record', label: t('recordGoOn'), icon: <Plus />, onSelect: handleGoOn }] : []),
        ...(editor.isEditable ? [{ key: 'rename', label: t('rename'), icon: <PencilLine />, onSelect: () => setIsRenaming(true) }] : []),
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
                {own === null ? (
                    <ActionMenu
                        trigger={
                            <Button type='button' size='icon-sm' variant='ghost' aria-label={t('fileMenu', { name })} className='print:hidden'>
                                <Ellipsis aria-hidden='true' />
                            </Button>
                        }
                        items={items}
                    />
                ) : (
                    <RecordedTime recording={own} className='pe-3' />
                )}
            </div>
            {file.url === null ? null : (
                <audio
                    ref={audioRef}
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
            {isNew ? null : <FileNote fileId={fileId} file={file} className='border-t border-border px-3 py-1.5' />}
            {file.url === null || isLocked ? null : (
                <Button
                    type='button'
                    size='sm'
                    variant='ghost'
                    aria-expanded={isReading}
                    onClick={() => setIsReading(!isReading)}
                    className='h-8 justify-start rounded-none border-0 border-t border-border px-3 text-2xs text-muted-foreground print:hidden'>
                    <Captions aria-hidden='true' />
                    {t('transcript')}
                </Button>
            )}
            {isReading ? <TranscriptView fileId={fileId} name={name} editor={editor} isMeetingOver={isMeetingOver} onSeek={handleSeek} /> : null}
            {isRenaming ? (
                <NameDialog
                    open
                    title={t('rename')}
                    label={t('fileName')}
                    initialName={name}
                    maxLength={FILE_NAME_MAX_LENGTH}
                    submitLabel={t('renameSubmit')}
                    cancelLabel={t('cancel')}
                    onSubmit={async (next) => {
                        updateAttributes({ caption: next })
                        if (file.status === 'ready' && !isLocked) void rename(fileId, next)
                        return true
                    }}
                    onOpenChange={setIsRenaming}
                />
            ) : null}
        </div>
    )
}
