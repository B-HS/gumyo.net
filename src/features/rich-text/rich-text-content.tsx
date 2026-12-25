import { renderToReactElement } from '@tiptap/static-renderer/pm/react'
import type { FC } from 'react'
import { z } from 'zod'
import { CodeBlock } from '@sharpening/core/components/code-block'
import { MediaImage } from '@sharpening/core/components/media-image'
import { cn } from '@sharpening/core/lib/cn'
import { getRichTextHeading } from '@features/rich-text/get-rich-text-heading'
import { getYoutubeEmbedSource } from '@features/rich-text/get-youtube-embed-source'
import type { RichTextDocument } from '@shared/lib/rich-text/rich-text-document'
import type { RichTextPolicy } from '@shared/lib/rich-text/rich-text-policy'
import {
    RICH_TEXT_HTTP_URL_PATTERN,
    RICH_TEXT_LINK_HTML_ATTRIBUTES,
    RICH_TEXT_NODE_TYPE,
    RICH_TEXT_YOUTUBE_OPTIONS,
} from '@shared/lib/rich-text/rich-text.constant'
import { Prose } from '@shared/ui/prose'

export type RichTextContentProps = { content: RichTextDocument; policy: RichTextPolicy; className?: string }

type RendererOptions = NonNullable<Parameters<typeof renderToReactElement>[0]['options']>

const PLAIN_LANGUAGE = 'text'
const CODE_LANGUAGE_PATTERN = /^[\w+#.-]{1,20}$/
const YOUTUBE_TITLE = 'YouTube'
const IMAGE_FRAME_CLASS_NAME = 'w-fit max-w-full border border-border bg-sidebar not-has-[img]:w-full [li_&]:mt-1.5'
const UNSIZED_IMAGE_FRAME_CLASS_NAME = 'has-[[data-slot=skeleton]]:min-h-24 has-[[data-slot=skeleton]]:w-full'

const NullableDimensionSchema = z.number().positive().nullable().catch(null)
const ImageAttributesSchema = z.object({
    src: z.string(),
    alt: z.string().nullable().catch(null),
    width: NullableDimensionSchema,
    height: NullableDimensionSchema,
})
const YoutubeAttributesSchema = z.object({ src: z.string(), start: z.number().int().nonnegative().catch(0) })
const LinkAttributesSchema = z.object({ href: z.string().regex(RICH_TEXT_HTTP_URL_PATTERN) })
const CodeLanguageSchema = z.string().regex(CODE_LANGUAGE_PATTERN).catch(PLAIN_LANGUAGE)

const createRendererOptions = ({ headingTags, resolveImageSource }: RichTextPolicy): RendererOptions => ({
    nodeMapping: {
        [RICH_TEXT_NODE_TYPE.HEADING]: ({ node, children }) => {
            const { tag: HeadingTag, level } = getRichTextHeading(headingTags, node.attrs.level)

            return <HeadingTag data-level={level}>{children}</HeadingTag>
        },
        [RICH_TEXT_NODE_TYPE.IMAGE]: ({ node }) => {
            const attributes = ImageAttributesSchema.safeParse(node.attrs)
            const source = attributes.success ? resolveImageSource(attributes.data.src) : null

            if (!attributes.success || source === null) return null

            const { alt, width, height } = attributes.data

            return (
                <MediaImage
                    src={source}
                    alt={alt ?? ''}
                    width={width ?? undefined}
                    height={height ?? undefined}
                    loading='lazy'
                    decoding='async'
                    className='h-auto max-w-full'
                    containerClassName={cn(IMAGE_FRAME_CLASS_NAME, (!width || !height) && UNSIZED_IMAGE_FRAME_CLASS_NAME)}
                />
            )
        },
        [RICH_TEXT_NODE_TYPE.YOUTUBE]: ({ node }) => {
            const attributes = YoutubeAttributesSchema.safeParse(node.attrs)
            const source = attributes.success ? getYoutubeEmbedSource(attributes.data.src, attributes.data.start) : null

            if (source === null) return null

            return (
                <iframe
                    src={source}
                    title={YOUTUBE_TITLE}
                    width={RICH_TEXT_YOUTUBE_OPTIONS.width}
                    height={RICH_TEXT_YOUTUBE_OPTIONS.height}
                    allowFullScreen
                />
            )
        },
        codeBlock: ({ node }) => {
            const language = CodeLanguageSchema.parse(node.attrs.language)

            return <CodeBlock code={node.textContent} language={language} isHighlighted={language !== PLAIN_LANGUAGE} />
        },
    },
    markMapping: {
        link: ({ mark, children }) => {
            const attributes = LinkAttributesSchema.safeParse(mark.attrs)

            if (!attributes.success) return <>{children}</>

            const { target, rel } = RICH_TEXT_LINK_HTML_ATTRIBUTES

            return (
                <a href={attributes.data.href} target={target} rel={rel}>
                    {children}
                </a>
            )
        },
    },
    unhandledNode: ({ children }) => <>{children}</>,
    unhandledMark: ({ children }) => <>{children}</>,
})

/**
 * Renders a stored document as React elements. Images, videos and links the policy does not allow are left out, and the rest stays.
 */
export const RichTextContent: FC<RichTextContentProps> = ({ content, policy, className }) => (
    <Prose className={className}>{renderToReactElement({ content, extensions: policy.extensions, options: createRendererOptions(policy) })}</Prose>
)
