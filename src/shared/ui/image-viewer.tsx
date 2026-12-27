'use client'

import type { ComponentProps, FC } from 'react'
import { ImageLightbox } from '@sharpening/core/components/image-lightbox'
import { cn } from '@sharpening/core/lib/cn'

export type ImageViewerProps = ComponentProps<typeof ImageLightbox>

const HIDDEN_POSITION_CLASS = '[&_span.tabular-nums]:hidden'

/** Large view of images. A single image has no position such as `1 / 1`, which the lightbox has no way to leave out. */
export const ImageViewer: FC<ImageViewerProps> = ({ className, ...props }) => (
    <ImageLightbox {...props} className={cn(props.images.length <= 1 && HIDDEN_POSITION_CLASS, className)} />
)
