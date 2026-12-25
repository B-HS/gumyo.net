'use client'

import { useEffect, useRef, useState, type FC } from 'react'
import { ImageOff } from 'lucide-react'
import { cn } from '@sharpening/core/lib/cn'
import type { getImageSource } from '@shared/lib/image/get-image-source'

export type MarkdownImageProps = {
    source: ReturnType<typeof getImageSource>
    alt: string
    fallbackLabel: string
    caption?: string
    width?: number
    height?: number
    maxHeight?: number
    className?: string
    isBlock: boolean
    isFramed?: boolean
    isEager: boolean
}

const FALLBACK_BOX_MIN_WIDTH = 96

export const MarkdownImage: FC<MarkdownImageProps> = ({
    source,
    alt,
    fallbackLabel,
    caption,
    width,
    height,
    maxHeight,
    className,
    isBlock,
    isFramed = isBlock,
    isEager,
}) => {
    const imageRef = useRef<HTMLImageElement>(null)
    const [isLoaded, setIsLoaded] = useState(false)
    const [hasFailed, setHasFailed] = useState(false)

    const { src, srcSet, sizes, loading, decoding } = source
    const hasWidth = width !== undefined
    const hasIntrinsicSize = hasWidth && height !== undefined
    const isFrameFitted = hasFailed ? hasWidth : isLoaded || hasIntrinsicSize
    const hasFallbackBox = isFramed || (hasWidth && width >= FALLBACK_BOX_MIN_WIDTH)
    const FrameTag = isBlock ? 'figure' : 'span'
    const CaptionTag = isBlock ? 'figcaption' : 'span'

    useEffect(() => {
        const image = imageRef.current
        if (!image?.complete) return

        if (image.naturalWidth > 0) {
            setIsLoaded(true)
            return
        }

        image.src = src
    }, [src])

    return (
        <FrameTag
            data-slot='markdown-image'
            className={cn(
                'max-w-full min-w-0 flex-col',
                isBlock ? 'flex' : 'inline-flex',
                isFramed ? 'border border-border bg-card align-top' : 'align-middle',
                isFramed && (isFrameFitted ? 'w-fit' : 'w-full'),
                className,
            )}>
            {hasFailed ? (
                <span
                    role='img'
                    aria-label={alt || fallbackLabel}
                    style={{ width, height: hasWidth ? undefined : height, aspectRatio: hasIntrinsicSize ? `${width} / ${height}` : undefined }}
                    className={cn(
                        'flex max-w-full items-center justify-center bg-muted/40 text-2xs text-muted-foreground',
                        hasFallbackBox ? 'min-h-24 min-w-24 flex-col gap-1.5 p-3 text-center' : 'gap-1',
                    )}>
                    <ImageOff className='size-4 shrink-0' aria-hidden='true' />
                    {(hasFallbackBox || !hasWidth) && <span className='leading-4'>{fallbackLabel}</span>}
                </span>
            ) : (
                <span
                    className={cn(
                        'relative isolate flex items-center justify-center overflow-hidden',
                        isFramed && 'bg-sidebar',
                        isFramed && !isFrameFitted && 'min-h-24',
                    )}>
                    {!isLoaded && <span aria-hidden='true' className='absolute inset-0 -z-10 animate-pulse bg-muted' />}
                    <img
                        ref={imageRef}
                        alt={alt}
                        width={hasIntrinsicSize ? width : undefined}
                        height={hasIntrinsicSize ? height : undefined}
                        loading={isEager ? 'eager' : loading}
                        decoding={decoding}
                        onLoad={() => setIsLoaded(true)}
                        onError={() => setHasFailed(true)}
                        style={{
                            width: hasWidth && !hasIntrinsicSize ? width : undefined,
                            maxHeight: hasWidth ? undefined : (height ?? maxHeight),
                        }}
                        className={cn('block h-auto max-w-full', !hasWidth && 'w-auto')}
                        sizes={sizes}
                        srcSet={srcSet}
                        src={src}
                    />
                </span>
            )}
            {isFramed && caption && (
                <CaptionTag className='w-0 min-w-full border-t border-border px-3 py-2 text-xs leading-relaxed text-muted-foreground'>
                    {caption}
                </CaptionTag>
            )}
        </FrameTag>
    )
}
