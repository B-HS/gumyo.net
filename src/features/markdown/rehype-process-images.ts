import type { Root } from 'hast'
import { visit } from 'unist-util-visit'
import { IMAGE_CLASS_NAMES } from '@features/markdown/markdown-sanitize-schema.constant'
import type { BodyImageMeta } from '@features/markdown/markdown.type'

type RehypeProcessImagesOptions = { imageMeta?: readonly BodyImageMeta[]; maxImageHeight?: number }

const ALT_WIDTH_PATTERN = /width:(\d+)/
const ALT_HEIGHT_PATTERN = /height:(\d+)/
const ALT_CLASS_PATTERN = /class:'([^']+)'/
const ALT_OPTION_BLOCK_PATTERN = /\{[^}]+\}/
const PIXEL_RADIX = 10

const toPixel = (match: RegExpMatchArray | null) => {
    const value = match?.[1]
    const pixel = value ? Number.parseInt(value, PIXEL_RADIX) : undefined

    return pixel && pixel > 0 ? pixel : undefined
}

const toAllowedClassNames = (match: RegExpMatchArray | null) => {
    const tokens = (match?.[1] ?? '').split(/\s+/).filter((token) => IMAGE_CLASS_NAMES.includes(token))

    return tokens.length > 0 ? tokens : undefined
}

const safeDecodeUri = (value: string) => {
    try {
        return decodeURI(value)
    } catch {
        return value
    }
}

const createImageMetaLookup = (imageMeta: readonly BodyImageMeta[]) => {
    const metaByUrl = new Map(imageMeta.flatMap((meta) => [[meta.url, meta] as const, [safeDecodeUri(meta.url), meta] as const]))

    return (src: string) => metaByUrl.get(src) ?? metaByUrl.get(safeDecodeUri(src))
}

const resolveImageSize = (altWidth: number | undefined, altHeight: number | undefined, meta: BodyImageMeta | undefined, maxImageHeight: number) => {
    if (altWidth && altHeight) return { width: altWidth, height: altHeight }
    if (!meta) return { width: altWidth, height: altHeight }
    if (altWidth) return { width: altWidth, height: Math.round((altWidth * meta.height) / meta.width) }

    const height = altHeight ?? Math.min(meta.height, maxImageHeight)

    return { width: Math.round((height * meta.width) / meta.height), height }
}

export const rehypeProcessImages =
    ({ imageMeta = [], maxImageHeight = Number.POSITIVE_INFINITY }: RehypeProcessImagesOptions = {}) =>
    (tree: Root) => {
        const findImageMeta = createImageMetaLookup(imageMeta)
        let isFirstImage = true

        visit(tree, 'element', (node) => {
            if (node.tagName !== 'img') return

            const src = node.properties.src
            if (typeof src !== 'string' || !src) return

            const rawAlt = typeof node.properties.alt === 'string' ? node.properties.alt : ''
            const { width, height } = resolveImageSize(
                toPixel(rawAlt.match(ALT_WIDTH_PATTERN)),
                toPixel(rawAlt.match(ALT_HEIGHT_PATTERN)),
                findImageMeta(src),
                maxImageHeight,
            )

            node.properties = {
                ...node.properties,
                src,
                alt: rawAlt.replace(ALT_OPTION_BLOCK_PATTERN, '').trim(),
                width,
                height,
                className: toAllowedClassNames(rawAlt.match(ALT_CLASS_PATTERN)),
                loading: isFirstImage ? 'eager' : 'lazy',
            }
            isFirstImage = false
        })
    }
