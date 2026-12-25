'use client'

import { Download, Eye, File, FileText, Image, X } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useEffect, useState } from 'react'
import type { FC } from 'react'
import { toast } from 'sonner'
import { Button } from '@sharpening/core/components/button'
import { Dialog, DialogClose, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@sharpening/core/components/dialog'
import { Spinner } from '@sharpening/core/components/spinner'
import type { fetchMailboxAttachment } from '@entities/mailbox/mailbox-attachment.api'
import type { MailboxAttachment } from '@entities/mailbox/mailbox.schema'
import { createImageUrl, getVisibleAttachments, isImageAttachment } from '@features/mail/attachment/attachment'
import { downloadBlob } from '@shared/lib/download-blob'
import { formatFileSize } from '@shared/lib/format-file-size'
import { removeDisguisingCharacters } from '@shared/mail/lib/disguising-characters'

type ReceivedAttachmentsProps = {
    attachments: MailboxAttachment[]
    messageId: number
    htmlContent: string | null
    fetchAttachment: typeof fetchMailboxAttachment
}

const CHIP_CELL_CLASS =
    'flex w-8 shrink-0 items-center justify-center border-s border-border text-muted-foreground outline-none transition-colors duration-150 hover:bg-muted/60 hover:text-foreground focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset disabled:pointer-events-none disabled:opacity-40'

const readFilename = ({ filename }: MailboxAttachment) => (filename === null ? null : removeDisguisingCharacters(filename))

const getFileIcon = (attachment: MailboxAttachment) => {
    if (isImageAttachment(attachment)) return Image
    if (attachment.mimeType?.includes('pdf')) return FileText
    return File
}

/** Files of a received message, except the images its body already shows. An image opens in a preview and other files are saved. */
export const ReceivedAttachments: FC<ReceivedAttachmentsProps> = ({ attachments, messageId, htmlContent, fetchAttachment }) => {
    const [downloadingIds, setDownloadingIds] = useState<ReadonlySet<number>>(new Set())
    const [previewAttachment, setPreviewAttachment] = useState<MailboxAttachment | null>(null)
    const [previewUrl, setPreviewUrl] = useState<string | null>(null)

    const t = useTranslations()

    const visibleAttachments = getVisibleAttachments(attachments, htmlContent)

    const handleDownload = async (attachment: MailboxAttachment) => {
        setDownloadingIds((prev) => new Set(prev).add(attachment.id))
        try {
            const blob = await fetchAttachment({ messageId, attachmentId: attachment.id })
            downloadBlob(blob, readFilename(attachment) ?? t('mail.attachmentDownloadFallbackName'))
        } catch {
            toast.error(t('mail.attachmentDownloadFailed'))
        } finally {
            setDownloadingIds((prev) => new Set([...prev].filter((id) => id !== attachment.id)))
        }
    }

    const handleActivate = (attachment: MailboxAttachment) => {
        if (isImageAttachment(attachment)) {
            setPreviewAttachment(attachment)
            return
        }
        void handleDownload(attachment)
    }

    useEffect(() => {
        if (!previewAttachment) return
        const controller = new AbortController()
        let objectUrl: string | null = null
        const loadPreview = async () => {
            try {
                const blob = await fetchAttachment({ messageId, attachmentId: previewAttachment.id }, controller.signal)
                const imageUrl = await createImageUrl(blob)
                if (controller.signal.aborted) {
                    URL.revokeObjectURL(imageUrl)
                    return
                }
                objectUrl = imageUrl
                setPreviewUrl(imageUrl)
            } catch {
                if (controller.signal.aborted) return
                toast.error(t('mail.attachmentDownloadFailed'))
                setPreviewAttachment(null)
            }
        }
        void loadPreview()
        return () => {
            controller.abort()
            if (objectUrl) URL.revokeObjectURL(objectUrl)
            setPreviewUrl(null)
        }
    }, [previewAttachment, messageId, fetchAttachment, t])

    if (visibleAttachments.length === 0) return null

    const previewFilename = previewAttachment && readFilename(previewAttachment)

    return (
        <div className='border-t border-border'>
            <h3 className='flex h-9 items-center gap-1.5 px-4 text-xs leading-none font-medium text-foreground'>
                {t('mail.attachments')}
                <span className='font-mono tabular-nums text-muted-foreground'>{visibleAttachments.length}</span>
            </h3>
            <ul className='flex flex-wrap gap-2 px-4 pb-4 pointer-coarse:gap-y-4'>
                {visibleAttachments.map((attachment) => {
                    const isDownloading = downloadingIds.has(attachment.id)
                    const FileIcon = getFileIcon(attachment)
                    return (
                        <li
                            key={attachment.id}
                            className='inline-flex h-8 max-w-full items-stretch overflow-hidden rounded-[var(--sp-radius-control)] border border-border bg-card text-xs'>
                            <button
                                type='button'
                                onClick={() => handleActivate(attachment)}
                                className='flex min-w-0 items-center gap-1.5 ps-2.5 pe-2 text-start outline-none transition-colors duration-150 hover:bg-muted/60 focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset'>
                                <FileIcon aria-hidden='true' className='size-3.5 shrink-0 text-muted-foreground' />
                                <span className='max-w-48 min-w-0 truncate leading-normal font-medium text-foreground'>
                                    {readFilename(attachment) ?? t('mail.attachmentUnnamed')}
                                </span>
                                <span className='shrink-0 font-mono text-2xs tabular-nums text-muted-foreground'>
                                    {attachment.sizeBytes ? formatFileSize(attachment.sizeBytes) : t('mail.attachmentUnknownSize')}
                                </span>
                            </button>
                            {isImageAttachment(attachment) && (
                                <button
                                    type='button'
                                    aria-label={t('mail.preview')}
                                    className={CHIP_CELL_CLASS}
                                    onClick={() => setPreviewAttachment(attachment)}>
                                    <Eye aria-hidden='true' className='size-3.5' />
                                </button>
                            )}
                            <button
                                type='button'
                                aria-label={t('mail.download')}
                                disabled={isDownloading}
                                className={CHIP_CELL_CLASS}
                                onClick={() => handleDownload(attachment)}>
                                {isDownloading ? (
                                    <Spinner label={t('common.loading')} className='size-3.5' />
                                ) : (
                                    <Download aria-hidden='true' className='size-3.5' />
                                )}
                            </button>
                        </li>
                    )
                })}
            </ul>
            <Dialog open={!!previewAttachment} onOpenChange={(isOpen) => !isOpen && setPreviewAttachment(null)}>
                <DialogContent hasCloseButton={false} aria-describedby={undefined} className='max-w-2xl'>
                    <DialogHeader className='flex-row items-center gap-2 py-3 pe-3'>
                        <DialogTitle className='min-w-0 flex-1 truncate leading-normal'>{previewFilename ?? t('mail.attachmentUnnamed')}</DialogTitle>
                        <DialogClose asChild>
                            <Button variant='ghost' size='icon-xs' aria-label={t('common.close')}>
                                <X aria-hidden='true' />
                            </Button>
                        </DialogClose>
                    </DialogHeader>
                    <div className='flex max-h-[70vh] items-center justify-center overflow-auto bg-sidebar'>
                        {previewUrl ? (
                            <img src={previewUrl} alt={previewFilename ?? ''} className='max-h-[70vh] max-w-full object-contain' />
                        ) : (
                            <div className='flex h-40 items-center justify-center'>
                                <Spinner label={t('common.loading')} />
                            </div>
                        )}
                    </div>
                    <DialogFooter>
                        <Button
                            variant='outline'
                            size='sm'
                            disabled={!previewAttachment}
                            onClick={() => previewAttachment && handleDownload(previewAttachment)}>
                            <Download aria-hidden='true' />
                            {t('mail.download')}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    )
}
