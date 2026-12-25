import type { ComponentProps, FC } from 'react'
import type { Element } from 'hast'
import { MarkdownImage } from '@features/markdown/markdown-image.client'
import { createBodyImageSizes } from '@features/markdown/markdown-image-sizes'
import { getImageSource } from '@shared/lib/image/get-image-source'

export type MarkdownImageElementProps = ComponentProps<'img'> & { node?: Element; fallbackLabel: string; maxHeight?: number }

const toPixel = (value: number | string | undefined) => {
    const pixel = Number(value)

    return value !== undefined && Number.isFinite(pixel) && pixel > 0 ? pixel : undefined
}

export const MarkdownImageElement: FC<MarkdownImageElementProps> = ({
    node,
    src,
    alt = '',
    width,
    height,
    className,
    loading,
    fallbackLabel,
    maxHeight,
}) => {
    if (typeof src !== 'string' || !src) return null

    const { title, dataBlock, dataFramed } = node?.properties ?? {}
    const imageWidth = toPixel(width)
    const imageHeight = toPixel(height)

    return (
        <MarkdownImage
            key={src}
            source={getImageSource(src, { sizes: createBodyImageSizes(imageWidth), width: imageWidth, height: imageHeight })}
            alt={alt}
            fallbackLabel={fallbackLabel}
            caption={typeof title === 'string' && title.trim() ? title.trim() : undefined}
            width={imageWidth}
            height={imageHeight}
            maxHeight={maxHeight}
            className={className}
            isBlock={dataBlock === true}
            isFramed={dataBlock === true || dataFramed === true}
            isEager={loading === 'eager'}
        />
    )
}
