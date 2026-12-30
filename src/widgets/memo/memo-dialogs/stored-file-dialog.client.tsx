'use client'

import { useQuery } from '@tanstack/react-query'
import { Download, ExternalLink, File } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, useState } from 'react'
import { toast } from 'sonner'
import { AspectRatio } from '@sharpening/core/components/aspect-ratio'
import { Button } from '@sharpening/core/components/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@sharpening/core/components/dialog'
import { MediaImage } from '@sharpening/core/components/media-image'
import { Skeleton } from '@sharpening/core/components/skeleton'
import { getAssetDetail } from '@entities/drive/drive.api'
import { downloadAsset } from '@entities/drive/drive.download'
import type { ConnectionOf } from '@entities/hub-memo/hub-memo.schema'
import { createStorageFolderHref } from '@features/memo/connection/connection-href'
import { formatFileSize } from '@shared/lib/format-file-size'
import { MEMO_QUERY_KEY } from '@shared/memo/query/query-key'
import { BusyButton } from '@shared/ui/busy-button'

type StoredFileDialogProps = { file: ConnectionOf<'file'>; onOpenChange: (isOpen: boolean) => void }

/** Its address works for five minutes. */
const ADDRESS_MS = 4 * 60_000
const FRAME_RATIO = 16 / 10

/** A file of the storage that a memo is connected to. It stays in the storage. */
export const StoredFileDialog: FC<StoredFileDialogProps> = ({ file: { assetId, title, detail }, onOpenChange }) => {
    const [isBusy, setIsBusy] = useState(false)

    const t = useTranslations('memo')
    const isImage = detail?.type === 'image'
    const { data, isError } = useQuery({
        queryKey: MEMO_QUERY_KEY.STORED_FILE(assetId),
        queryFn: () => getAssetDetail(assetId),
        enabled: isImage,
        staleTime: ADDRESS_MS,
        gcTime: ADDRESS_MS,
        retry: false,
    })

    const download = async () => {
        setIsBusy(true)
        try {
            await downloadAsset(assetId)
        } catch {
            toast.error(t('connection.fileFailed'))
        }
        setIsBusy(false)
    }

    const renderPicture = () => {
        if (!isImage || isError)
            return (
                <span className='flex size-full items-center justify-center'>
                    <File aria-hidden='true' strokeWidth={1.5} className='size-10 text-muted-foreground' />
                </span>
            )
        if (data === undefined) return <Skeleton className='size-full' />
        return (
            <MediaImage src={data.url} alt={title} labels={{ failureMessage: t('connection.fileFailed') }} containerClassName='size-full min-h-0' />
        )
    }

    return (
        <Dialog open onOpenChange={onOpenChange}>
            <DialogContent data-slot='stored-file-dialog'>
                <DialogHeader>
                    <DialogTitle className='truncate'>{title}</DialogTitle>
                    <DialogDescription>
                        {[detail === null ? null : formatFileSize(detail.sizeBytes), t('connection.fileKept')].filter(Boolean).join(', ')}
                    </DialogDescription>
                </DialogHeader>
                <AspectRatio ratio={FRAME_RATIO} className='overflow-hidden bg-sidebar'>
                    {renderPicture()}
                </AspectRatio>
                <DialogFooter>
                    <Button asChild variant='ghost' size='sm'>
                        <a href={createStorageFolderHref(detail?.folderId ?? null)} target='_blank' rel='noopener noreferrer'>
                            {t('connection.fileFolder')}
                            <ExternalLink aria-hidden='true' />
                            <span className='sr-only'>{t('connection.newTab')}</span>
                        </a>
                    </Button>
                    <BusyButton type='button' isBusy={isBusy} onClick={() => void download()}>
                        <Download aria-hidden='true' />
                        {t('connection.fileDownload')}
                    </BusyButton>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
