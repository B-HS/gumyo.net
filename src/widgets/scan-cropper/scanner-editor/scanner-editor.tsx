'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { toast } from 'sonner'
import { CornerEditor } from '@features/scan-cropper/corner-editor/corner-editor'
import { SavePanel } from '@features/scan-cropper/save-panel/save-panel'
import { ScannerToolbar } from '@features/scan-cropper/scanner-toolbar/scanner-toolbar'
import type { ScanMode } from '@shared/scan-cropper/constants/scanner'
import { SCAN_ERROR_KEY } from '@shared/scan-cropper/i18n/error-keys'
import { ScanError } from '@shared/scan-cropper/lib/errors'
import type { LoadedImage } from '@shared/scan-cropper/lib/image.type'
import { useScan } from '@widgets/scan-cropper/scanner-editor/use-scan'

export type ScannerEditorProps = {
    photo: LoadedImage
    isPhotoLoading: boolean
    mode: ScanMode
    onModeChange: (mode: ScanMode) => void
}

export const ScannerEditor: FC<ScannerEditorProps> = ({ photo, isPhotoLoading, mode, onModeChange }) => {
    const t = useTranslations()

    const handleScanError = (error: unknown) => {
        toast.error(t(error instanceof ScanError ? SCAN_ERROR_KEY[error.code] : 'errors.scanFailed'))
    }

    const { points, setPoints, resetPoints, result, isScanning, isStale, runScan } = useScan({
        photo,
        mode,
        isPhotoLoading,
        onError: handleScanError,
    })
    const sizeLabel = `${photo.width} × ${photo.height}`

    const handleModeChange = (nextMode: ScanMode) => {
        if (isScanning || isPhotoLoading) return

        onModeChange(nextMode)
        if (result) void runScan(nextMode)
    }

    const handleScan = () => void runScan()

    return (
        <main className='grid flex-1 lg:grid-cols-[minmax(0,1fr)_360px]'>
            <h1 className='sr-only'>{t('editor.title')}</h1>
            <section className='flex min-w-0 flex-col border-border max-lg:border-b lg:border-e'>
                <ScannerToolbar
                    fileName={photo.fileName}
                    sizeLabel={sizeLabel}
                    mode={mode}
                    isPhotoLoading={isPhotoLoading}
                    isScanning={isScanning}
                    isStale={isStale}
                    onModeChange={handleModeChange}
                    onReset={resetPoints}
                    onScan={handleScan}
                />
                <div className='flex flex-1 flex-col bg-sidebar p-4'>
                    <CornerEditor image={photo.canvas} imageWidth={photo.width} imageHeight={photo.height} points={points} onChange={setPoints} />
                </div>
                <div className='flex min-h-9 shrink-0 items-center gap-2.5 border-t border-border bg-card px-3.5 py-2 text-2xs leading-normal text-muted-foreground'>
                    <p className='min-w-0 flex-1'>
                        <span role='status'>{isPhotoLoading ? t('editor.preparingScan') : null}</span>
                        {isPhotoLoading ? null : (
                            <>
                                {t('editor.hint')} <span className='max-sm:hidden'>{t('editor.hintKeyboard')}</span>
                            </>
                        )}
                    </p>
                    <span className='shrink-0 font-mono tabular-nums sm:hidden'>{sizeLabel}</span>
                </div>
            </section>
            <SavePanel
                result={result}
                sourceFileName={photo.fileName}
                isScanning={isScanning}
                isPhotoLoading={isPhotoLoading}
                isStale={isStale}
                onScan={handleScan}
            />
        </main>
    )
}
