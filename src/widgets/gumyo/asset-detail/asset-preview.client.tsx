'use client'

import { File, FileArchive, FileImage, FileText, FileVideo, type LucideIcon, Music } from 'lucide-react'
import Image from 'next/image'
import { type FC, useState } from 'react'
import { MediaImage } from '@sharpening/core/components/media-image'
import type { DriveAssetDetail, DriveKind } from '@entities/drive/drive.type'
import { readStorageTiers } from '@entities/gumyo/drive-admin/drive-admin.schema'
import { DRIVE_KIND_LABEL } from '@features/gumyo/drive-label/drive-label.constant'

type AssetPreviewProps = { asset: DriveAssetDetail }

const ICON_STROKE_WIDTH = 1.5
const ICON_BY_KIND = {
    image: FileImage,
    document: FileText,
    video: FileVideo,
    audio: Music,
    archive: FileArchive,
    other: File,
} as const satisfies Record<DriveKind, LucideIcon>

const canShowOriginal = ({ uploadStatus, storageTiers }: DriveAssetDetail) =>
    uploadStatus === 'ready' && readStorageTiers(storageTiers).includes('fast')

/**
 * Picture of an image file, or the icon of its kind. Give it the ID of the file as `key`.
 * An image that is only on Google Drive gets its thumbnail, because the hub counts reading the original from there as opening the file.
 * The first address stays while it works, so a new signed address does not load the picture again.
 */
export const AssetPreview: FC<AssetPreviewProps> = ({ asset }) => {
    const { originalName, kind, url, thumbnail } = asset
    const [shownUrl, setShownUrl] = useState(url)
    const [hasFailed, setHasFailed] = useState(false)

    if (hasFailed && shownUrl !== url) {
        setShownUrl(url)
        setHasFailed(false)
    }

    const Icon = ICON_BY_KIND[kind]
    const isImage = kind === 'image'

    const renderContent = () => {
        if (isImage && canShowOriginal(asset))
            return (
                <MediaImage
                    src={shownUrl}
                    alt={originalName}
                    labels={{ failureMessage: '그림을 불러오지 못했습니다.' }}
                    containerClassName='size-full min-h-0 bg-transparent'
                    className='size-full object-contain'
                    onError={() => setHasFailed(true)}
                />
            )
        if (isImage && thumbnail !== null) return <Image src={thumbnail} alt={originalName} fill unoptimized className='object-contain' />

        return (
            <div className='flex flex-col items-center gap-3 text-muted-foreground'>
                <Icon aria-hidden='true' strokeWidth={ICON_STROKE_WIDTH} className='size-16' />
                <p className='text-2xs'>{isImage ? '미리 볼 그림이 없습니다.' : `${DRIVE_KIND_LABEL[kind]} 파일은 내려받아서 봅니다.`}</p>
            </div>
        )
    }

    return (
        <div data-slot='asset-preview' className='relative flex h-72 items-center justify-center overflow-hidden bg-sidebar p-3.5 md:h-112'>
            {renderContent()}
        </div>
    )
}
