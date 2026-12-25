'use client'

import { useTranslations } from 'next-intl'
import type { FC, RefObject } from 'react'
import { Spinner } from '@sharpening/core/components/spinner'
import { cn } from '@sharpening/core/lib/cn'
import { SCAN_MODE_KEY } from '@shared/scan-cropper/i18n/scan-mode-keys'
import type { ImageSize } from '@shared/scan-cropper/lib/export-image'
import type { ScanResult } from '@shared/scan-cropper/lib/image.type'
import { BusyButton } from '@shared/ui/busy-button'
import { EmptyState } from '@shared/ui/empty-state'
import { PixelSizeText } from '@features/scan-cropper/pixel-size-text/pixel-size-text'

type ResultPreviewProps = {
    result: ScanResult | null
    outputSize: ImageSize | null
    previewRef: RefObject<HTMLCanvasElement | null>
    isScanning: boolean
    isPhotoLoading: boolean
    isStale: boolean
    onScan: () => void
}

export const ResultPreview: FC<ResultPreviewProps> = ({ result, outputSize, previewRef, isScanning, isPhotoLoading, isStale, onScan }) => {
    const t = useTranslations()

    return (
        <>
            <div className='relative flex min-h-55 items-center justify-center border-b border-border bg-sidebar p-4'>
                {result ? (
                    <canvas
                        ref={previewRef}
                        role='img'
                        aria-label={t('result.previewAria')}
                        className='max-h-75 w-auto max-w-full border border-border bg-white'
                    />
                ) : (
                    <EmptyState
                        size='section'
                        title={t('result.emptyTitle')}
                        description={t('result.emptyBody')}
                        action={
                            <BusyButton variant='outline' isBusy={isScanning || isPhotoLoading} onClick={onScan}>
                                {t('result.scanCta')}
                            </BusyButton>
                        }
                        className='bg-transparent p-0'
                    />
                )}
                <div
                    role='status'
                    className={cn(
                        'absolute inset-0 flex items-center justify-center gap-1.5 text-xs font-medium',
                        !isScanning && 'pointer-events-none',
                        isScanning && (result ? 'bg-background/80' : 'bg-sidebar'),
                    )}>
                    {isScanning ? (
                        <>
                            <Spinner aria-hidden='true' className='size-3.5 text-signal' />
                            {t('result.scanning')}
                        </>
                    ) : null}
                </div>
            </div>
            {result && outputSize ? (
                <div className='flex flex-col gap-1.5 border-b border-border px-3.5 py-3 text-2xs leading-4 text-muted-foreground'>
                    <p className='flex items-center justify-between gap-2.5'>
                        <span>{t('save.previewNote')}</span>
                        <span>{t.rich('save.outputSize', { ...outputSize, n: (size) => <PixelSizeText>{size}</PixelSizeText> })}</span>
                    </p>
                    <p className='flex items-center justify-between gap-2.5'>
                        <span>
                            {t.rich('result.meta', {
                                mode: t(SCAN_MODE_KEY[result.mode]),
                                width: result.image.width,
                                height: result.image.height,
                                n: (size) => <PixelSizeText>{size}</PixelSizeText>,
                            })}
                        </span>
                        <span>{t('result.processed')}</span>
                    </p>
                    {isStale ? <p className='text-signal'>{t('save.staleNote')}</p> : null}
                </div>
            ) : null}
        </>
    )
}
