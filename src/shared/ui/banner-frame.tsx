import type { ComponentProps, FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'

export type BannerFrameProps = ComponentProps<'div'>

/**
 * 128px strip that crops the image inside to its middle. A preview shows the same crop as the real page only when both strips are equally wide.
 */
export const BannerFrame: FC<BannerFrameProps> = ({ className, ...props }) => (
    <div
        data-slot='banner-frame'
        {...props}
        className={cn('relative h-32 shrink-0 overflow-hidden border-b border-border bg-muted [&_img]:size-full [&_img]:object-cover', className)}
    />
)
