'use client'

import Image from 'next/image'
import { type FC, useState } from 'react'
import { AspectRatio } from '@sharpening/core/components/aspect-ratio'
import { MediaImage } from '@sharpening/core/components/media-image'
import { Skeleton } from '@sharpening/core/components/skeleton'
import { cn } from '@sharpening/core/lib/cn'
import type { DriveItem } from '@entities/drive/drive.type'
import { getItemName, isImageAsset } from '@entities/drive/drive.util'
import { ItemIcon } from '@features/storage/file-thumbnail/item-icon'

export type FilePreviewFrameProps = { item: DriveItem; originalUrl: string | null; hasOriginalFailed: boolean; failureMessage: string }

const FRAME_RATIO = 16 / 9
const ICON_STROKE_WIDTH = 1.5
const UNAVAILABLE_IMAGE_URL = 'data:,'

/** Shows the thumbnail of an image until the original has loaded. Any other item gets the large icon of its kind. */
export const FilePreviewFrame: FC<FilePreviewFrameProps> = ({ item, originalUrl, hasOriginalFailed, failureMessage }) => {
    const [settled, setSettled] = useState<{ url: string; isLoaded: boolean } | null>(null)

    const name = getItemName(item)
    const thumbnail = item.kind === 'asset' ? item.data.thumbnail : null
    const url = originalUrl ?? (hasOriginalFailed ? UNAVAILABLE_IMAGE_URL : null)
    const isSettled = url !== null && settled?.url === url
    const hasThumbnail = thumbnail !== null && !isSettled

    return (
        <AspectRatio ratio={FRAME_RATIO} className='flex items-center justify-center overflow-hidden bg-sidebar'>
            {isImageAsset(item) ? (
                <>
                    {hasThumbnail ? <Image src={thumbnail} alt={url === null ? name : ''} fill unoptimized className='object-contain' /> : null}
                    {url === null && !hasThumbnail ? <Skeleton aria-hidden='true' className='size-full' /> : null}
                    {url === null ? null : (
                        <MediaImage
                            src={url}
                            alt={name}
                            labels={{ failureMessage }}
                            containerClassName={cn(
                                'size-full min-h-0',
                                (!isSettled || settled.isLoaded) && 'bg-transparent',
                                hasThumbnail && '*:data-[slot=skeleton]:hidden',
                            )}
                            className='size-full object-contain'
                            onLoad={() => setSettled({ url, isLoaded: true })}
                            onError={() => setSettled({ url, isLoaded: false })}
                        />
                    )}
                </>
            ) : (
                <ItemIcon item={item} strokeWidth={ICON_STROKE_WIDTH} className='size-16 text-muted-foreground' />
            )}
        </AspectRatio>
    )
}
