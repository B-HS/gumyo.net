'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { ImageLightbox } from '@sharpening/core/components/image-lightbox'
import type { DriveAsset } from '@entities/drive/drive.type'

export type ImagePreviewProps = {
    asset: DriveAsset
    originalUrl: string | null
    hasOriginalFailed: boolean
    isOpen: boolean
    onOpenChange: (isOpen: boolean) => void
}

/** Shows one image in a large dialog named after the file. The thumbnail stands in until the original has loaded. */
export const ImagePreview: FC<ImagePreviewProps> = ({ asset, originalUrl, hasOriginalFailed, isOpen, onOpenChange }) => {
    const t = useTranslations()
    const pendingStatus = hasOriginalFailed ? 'error' : 'loading'

    return (
        <ImageLightbox
            images={[
                {
                    id: String(asset.id),
                    url: originalUrl ?? '',
                    alt: asset.originalName,
                    caption: asset.originalName,
                    previewUrl: asset.thumbnail ?? undefined,
                    status: originalUrl === null ? pendingStatus : undefined,
                },
            ]}
            isOpen={isOpen}
            onOpenChange={onOpenChange}
            labels={{ title: '{name}', close: t('ui.close'), loading: t('previewLoading'), failureMessage: t('imageLoadFailed') }}
        />
    )
}
