'use client'

import { Download, Share2, TriangleAlert } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { toast } from 'sonner'
import { FieldDescription } from '@sharpening/core/components/field'
import { downloadBlob } from '@shared/lib/download-blob'
import { formatFileSize } from '@shared/lib/format-file-size'
import { EXPORT_FORMAT_LABEL, type ExportFormat } from '@shared/scan-cropper/constants/scanner'
import { useShareCapability } from '@shared/scan-cropper/hooks/use-share-capability'
import { shareImage } from '@shared/scan-cropper/lib/share-image'
import { ActionAlert } from '@shared/ui/action-alert'
import { BusyButton } from '@shared/ui/busy-button'
import { FactTiles } from '@shared/ui/fact-tiles'

type SaveActionsProps = {
    blob: Blob | null
    format: ExportFormat
    fileName: string
    isExporting: boolean
    isBlocked: boolean
    hasError: boolean
}

const EMPTY_SIZE = '—'

export const SaveActions: FC<SaveActionsProps> = ({ blob, format, fileName, isExporting, isBlocked, hasError }) => {
    const t = useTranslations()
    const { isSupported, isMobile } = useShareCapability()
    const formatLabel = EXPORT_FORMAT_LABEL[format]
    const [size, unit] = blob ? formatFileSize(blob.size).split(' ') : [EMPTY_SIZE]
    const isMobileShare = isSupported && isMobile

    const handleDownload = () => {
        if (!blob) return

        downloadBlob(blob, fileName)
        toast.success(t('toast.saved'), { description: fileName })
    }

    const handleShare = async () => {
        if (!blob) return

        try {
            await shareImage(blob, fileName, format, t('save.shareTitle'))
        } catch (error) {
            if (error instanceof Error && error.name === 'AbortError') return

            toast.error(t('errors.shareFailed'))
        }
    }

    const buttonProps = {
        size: 'lg',
        className: 'w-full',
        isBusy: isExporting || (blob !== null && isBlocked),
        disabled: !isExporting && blob === null,
    } as const

    const downloadButton = (
        <BusyButton {...buttonProps} variant={isMobileShare ? 'outline' : 'default'} icon={<Download aria-hidden='true' />} onClick={handleDownload}>
            {isMobileShare ? t('save.downloadFile') : t('save.download', { format: formatLabel })}
        </BusyButton>
    )
    const shareButton = isSupported ? (
        <BusyButton
            {...buttonProps}
            variant={isMobileShare ? 'default' : 'outline'}
            icon={<Share2 aria-hidden='true' />}
            onClick={() => void handleShare()}>
            {t(isMobileShare ? 'save.saveToPhotos' : 'save.share')}
        </BusyButton>
    ) : null

    return (
        <>
            <FactTiles
                size='value'
                className='border-b'
                items={[
                    {
                        id: 'estimated-size',
                        label: t('save.estimatedSize'),
                        isMono: !isExporting,
                        value: (
                            <span className='flex h-7 items-baseline justify-between gap-2.5'>
                                {isExporting ? (
                                    <span key='calculating' className='text-xs font-normal tracking-normal text-muted-foreground'>
                                        {t('save.calculating')}
                                    </span>
                                ) : (
                                    <span key='size'>
                                        {size}
                                        {unit ? <span className='text-2xs font-normal tracking-normal text-muted-foreground'> {unit}</span> : null}
                                    </span>
                                )}
                                <span className='text-2xs font-normal tracking-normal text-muted-foreground'>{formatLabel}</span>
                            </span>
                        ),
                    },
                ]}
            />
            <div className='flex flex-col gap-2 border-b border-border p-3.5'>
                {hasError ? <ActionAlert variant='destructive' icon={<TriangleAlert />} description={t('errors.saveFailed')} /> : null}
                {isMobileShare ? shareButton : downloadButton}
                {isMobileShare ? downloadButton : shareButton}
                <FieldDescription className='text-center'>{t(isMobileShare ? 'save.shareHint' : 'save.localNote')}</FieldDescription>
            </div>
        </>
    )
}
