import { getImageProps } from 'next/image'
import type { ComponentProps } from 'react'
import { isOptimizableImageSrc } from '@shared/lib/image/is-optimizable-image-src'

type ImageSource = { src: string } & Pick<ComponentProps<'img'>, 'srcSet' | 'sizes' | 'loading' | 'decoding'>
type ImageSourceOptions = { sizes?: string; width?: number; height?: number }

/**
 * Builds the source attributes of an `<img>`: optimized ones for an allowed host, the original URL for any other.
 * The image fills its box unless both `width` and `height` are given.
 * @param src - image URL as written in the content
 */
export const getImageSource = (src: string, { sizes, width, height }: ImageSourceOptions = {}): ImageSource => {
    if (!isOptimizableImageSrc(src)) return { src, loading: 'lazy', decoding: 'async' }

    const { props } = getImageProps({ src, alt: '', sizes, ...(width && height ? { width, height } : { fill: true }) })

    return { src: props.src, srcSet: props.srcSet, sizes: props.sizes, loading: props.loading, decoding: props.decoding }
}
