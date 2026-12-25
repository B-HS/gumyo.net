'use client'

import { ImagePlus } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import { type FC, type MouseEvent, useRef, useState } from 'react'
import { toast } from 'sonner'
import { GoToTopRail } from '@sharpening/core/components/go-to-top'
import { PhotoDropzone } from '@features/scan-cropper/photo-dropzone/photo-dropzone'
import { ScannerHero } from '@features/scan-cropper/scanner-hero/scanner-hero'
import { useFileDrop } from '@shared/hooks/use-file-drop'
import { useUnsavedChangesWarning } from '@shared/hooks/use-unsaved-changes-warning'
import { useSetLocale } from '@shared/i18n/use-set-locale'
import { getLocalizedPath } from '@shared/lib/seo/localized-url'
import { MAX_UPLOAD_MB, type ScanMode } from '@shared/scan-cropper/constants/scanner'
import { IMAGE_LOAD_ERROR_KEY } from '@shared/scan-cropper/i18n/error-keys'
import { ImageLoadError } from '@shared/scan-cropper/lib/errors'
import { IMAGE_FILE_ACCEPT } from '@shared/scan-cropper/lib/image-format'
import { BarButton } from '@shared/ui/bar-button'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'
import { FilePickerInput } from '@shared/ui/file-picker-input'
import { PageScrollTools } from '@shared/ui/page-scroll-tools'
import { usePhotoSource } from '@widgets/scan-cropper/document-scanner/use-photo-source'
import { ScannerEditor } from '@widgets/scan-cropper/scanner-editor/scanner-editor'
import { SeoContent } from '@widgets/scan-cropper/seo-content/seo-content'
import { ScanCropperHeader } from '@widgets/scan-cropper/site-header/site-header'

export const DocumentScanner: FC = () => {
    const fileInputRef = useRef<HTMLInputElement>(null)
    const [mode, setMode] = useState<ScanMode>('color')
    const [isHomeDialogOpen, setIsHomeDialogOpen] = useState(false)
    const t = useTranslations()
    const locale = useLocale()
    const setLocale = useSetLocale()

    const handleLoadError = (error: unknown) => {
        toast.error(error instanceof ImageLoadError ? t(IMAGE_LOAD_ERROR_KEY[error.code], { size: MAX_UPLOAD_MB }) : t('errors.fileLoad'))
    }

    const { photo, isLoading, open, clear } = usePhotoSource({ onError: handleLoadError })
    const hasPhoto = photo !== null

    const handleFiles = ([file]: File[]) => {
        if (file) void open(file)
    }

    const handlePick = () => fileInputRef.current?.click()

    const handleBrandClick = (event: MouseEvent<HTMLAnchorElement>) => {
        if (!hasPhoto) return

        event.preventDefault()
        setIsHomeDialogOpen(true)
    }

    const handleHomeConfirm = () => {
        const { search, hash } = window.location
        clear()
        window.history.replaceState(null, '', `${getLocalizedPath('scan-cropper', '/', locale)}${search}${hash}`)
    }

    const { isDragging, dropTargetProps } = useFileDrop({ onDrop: handleFiles, isDisabled: isLoading || hasPhoto })
    useUnsavedChangesWarning(hasPhoto)

    return (
        <div className='flex min-h-dvh flex-col' {...dropTargetProps}>
            <FilePickerInput ref={fileInputRef} accept={IMAGE_FILE_ACCEPT} onSelect={handleFiles} />
            <ScanCropperHeader
                action={
                    hasPhoto ? (
                        <BarButton
                            label={t('header.replacePhoto')}
                            aria-label={isLoading ? t('ui.loading') : t('header.replacePhoto')}
                            icon={<ImagePlus />}
                            isBusy={isLoading}
                            isCollapsible
                            onClick={handlePick}
                        />
                    ) : null
                }
                onBrandClick={handleBrandClick}
                onLocaleChange={hasPhoto ? setLocale : undefined}
            />
            {hasPhoto ? (
                <ScannerEditor photo={photo} isPhotoLoading={isLoading} mode={mode} onModeChange={setMode} />
            ) : (
                <>
                    <main className='flex flex-1 flex-col'>
                        <ScannerHero>
                            <PhotoDropzone isLoading={isLoading} isDragging={isDragging} onPick={handlePick} />
                        </ScannerHero>
                        <SeoContent />
                    </main>
                    <GoToTopRail />
                </>
            )}
            <PageScrollTools goToTopLabel={t('ui.goToTop')} hasGoToTop={!hasPhoto} />
            <ConfirmDialog
                open={isHomeDialogOpen}
                onOpenChange={setIsHomeDialogOpen}
                title={t('home.dialogTitle')}
                description={t('home.dialogBody')}
                cancelLabel={t('home.dialogCancel')}
                confirmLabel={t('home.dialogConfirm')}
                onConfirm={handleHomeConfirm}
            />
        </div>
    )
}
