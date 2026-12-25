'use client'

import Image from 'next/image'
import { type FC, useState } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import type { DriveItem } from '@entities/drive/drive.type'
import { isImageAsset } from '@entities/drive/drive.util'
import { ItemIcon } from '@features/storage/file-thumbnail/item-icon'

const ICON_STROKE_WIDTH = 1.5

export type FileThumbnailProps = { item: DriveItem; size: number; iconClassName: string; className?: string }

/** Shows the small picture of an image, or the icon of the kind when there is none or it fails to load. */
export const FileThumbnail: FC<FileThumbnailProps> = ({ item, size, iconClassName, className }) => {
    const [failedUrl, setFailedUrl] = useState<string | null>(null)
    const thumbnail = item.kind === 'asset' && isImageAsset(item) ? item.data.thumbnail : null

    return (
        <span className={cn('flex shrink-0 items-center justify-center overflow-hidden', className)}>
            {thumbnail && thumbnail !== failedUrl ? (
                <Image
                    src={thumbnail}
                    alt=''
                    width={size}
                    height={size}
                    unoptimized
                    draggable={false}
                    className='size-full object-cover'
                    onError={() => setFailedUrl(thumbnail)}
                />
            ) : (
                <ItemIcon item={item} strokeWidth={ICON_STROKE_WIDTH} className={cn('text-muted-foreground', iconClassName)} />
            )}
        </span>
    )
}
