'use client'

import { Upload } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, useId } from 'react'
import { Spinner } from '@sharpening/core/components/spinner'
import { Typography } from '@sharpening/core/components/typography'
import { MAX_UPLOAD_MB } from '@shared/scan-cropper/constants/scanner'
import { IMAGE_FORMATS_LABEL } from '@shared/scan-cropper/lib/image-format'
import { BusyButton } from '@shared/ui/busy-button'
import { EmptyState } from '@shared/ui/empty-state'
import { FileDropOverlay } from '@shared/ui/file-drop-overlay'

export type PhotoDropzoneProps = { isLoading: boolean; isDragging: boolean; onPick: () => void }

const STEP_NUMBER = '01'

export const PhotoDropzone: FC<PhotoDropzoneProps> = ({ isLoading, isDragging, onPick }) => {
    const t = useTranslations()
    const limitsId = useId()

    return (
        <div aria-busy={isLoading} data-slot='photo-dropzone' className='relative flex min-h-95 flex-1 flex-col bg-background p-4 sm:p-6'>
            <Typography asChild variant='eyebrow'>
                <div className='flex items-center justify-between'>
                    <span>{t('dropzone.eyebrow')}</span>
                    <span aria-hidden='true' className='font-mono'>
                        {STEP_NUMBER}
                    </span>
                </div>
            </Typography>
            <div className='flex flex-1 flex-col items-center justify-center gap-4 py-10'>
                <EmptyState
                    hasReticle
                    size='inline'
                    icon={isLoading ? <Spinner className='size-6 text-current' /> : <Upload />}
                    title={isLoading ? t('dropzone.preparingTitle') : t('dropzone.title')}
                    description={isLoading ? t('dropzone.preparingHint') : t('dropzone.subtitle')}
                    action={
                        <BusyButton
                            type='button'
                            size='default'
                            isBusy={isLoading}
                            busyLabel={t('dropzone.preparing')}
                            icon={<Upload aria-hidden='true' />}
                            aria-describedby={limitsId}
                            onClick={onPick}>
                            {t('dropzone.select')}
                        </BusyButton>
                    }
                    className='bg-transparent p-0'
                />
                <div id={limitsId} className='flex max-w-md flex-col items-center gap-1 text-center text-2xs text-balance text-muted-foreground'>
                    <p>{IMAGE_FORMATS_LABEL}</p>
                    <p className='tabular-nums'>{t('dropzone.maxSize', { size: MAX_UPLOAD_MB })}</p>
                </div>
            </div>
            <FileDropOverlay isDragging={isDragging} title={t('dropzone.title')} description={t('dropzone.subtitle')} />
        </div>
    )
}
