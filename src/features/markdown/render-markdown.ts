import { Fragment, jsx, jsxs } from 'react/jsx-runtime'
import rehypeExternalLinks from 'rehype-external-links'
import rehypeReact from 'rehype-react'
import rehypeSanitize from 'rehype-sanitize'
import rehypeSlug from 'rehype-slug'
import remarkBreaks from 'remark-breaks'
import remarkGfm from 'remark-gfm'
import remarkParse from 'remark-parse'
import remarkRehype from 'remark-rehype'
import { unified } from 'unified'
import { formatLabel } from '@sharpening/core/lib/labels'
import { createMarkdownComponents } from '@features/markdown/markdown-components'
import { BODY_IMAGE_DEFAULT_HEIGHT } from '@features/markdown/markdown-image-sizes'
import { EXTERNAL_LINK_OPTIONS, MARKDOWN_SANITIZE_SCHEMA } from '@features/markdown/markdown-sanitize-schema.constant'
import type { BodyImageMeta, MarkdownLabels } from '@features/markdown/markdown.type'
import { createRehypeBodySteps } from '@features/markdown/rehype-body-steps'
import { rehypeProcessImages } from '@features/markdown/rehype-process-images'
import { rehypeResolveSourceUrls } from '@features/markdown/rehype-resolve-source-urls'
import type { TocItem } from '@features/markdown/toc.type'

type RenderMarkdownOptions = { labels: MarkdownLabels; imageMeta?: readonly BodyImageMeta[]; maxImageHeight?: number | null; baseUrl?: string }

const formatReferenceNumber = (referenceIndex: number, rereferenceIndex: number) =>
    rereferenceIndex > 1 ? `${referenceIndex + 1}-${rereferenceIndex}` : referenceIndex + 1

/**
 * Renders markdown and returns React nodes with the heading outline.
 * Runs synchronously, so Server Components and Client Components can both call it during render.
 * @param markdown - raw body
 * @param options - `labels`: texts of the body, `imageMeta`: intrinsic sizes of body images keyed by URL. The alt size syntax wins over them, `maxImageHeight`: tallest height of an image without a size in its alt, 300px by default, `null` for no limit, `baseUrl`: address of the source page, for its relative links and images
 */
export const renderMarkdown = (
    markdown: string,
    { labels, imageMeta, maxImageHeight = BODY_IMAGE_DEFAULT_HEIGHT, baseUrl }: RenderMarkdownOptions,
) => {
    const imageHeightLimit = maxImageHeight ?? undefined
    let toc: TocItem[] = []

    const file = unified()
        .use(remarkParse)
        .use(remarkGfm)
        .use(remarkBreaks)
        .use(remarkRehype, {
            allowDangerousHtml: false,
            clobberPrefix: '',
            footnoteLabel: labels.footnotes,
            footnoteLabelTagName: 'p',
            footnoteLabelProperties: {},
            footnoteBackLabel: (referenceIndex: number, rereferenceIndex: number) =>
                formatLabel(labels.footnoteBackLink, { number: formatReferenceNumber(referenceIndex, rereferenceIndex) }),
        })
        .use(rehypeSlug)
        .use(rehypeResolveSourceUrls, baseUrl)
        .use(rehypeExternalLinks, EXTERNAL_LINK_OPTIONS)
        .use(rehypeProcessImages, { imageMeta, maxImageHeight: imageHeightLimit })
        .use(rehypeSanitize, MARKDOWN_SANITIZE_SCHEMA)
        .use(
            createRehypeBodySteps({
                headingLinkLabel: labels.headingLink,
                onCollectToc: (items) => {
                    toc = items
                },
            }),
        )
        .use(rehypeReact, {
            Fragment,
            jsx,
            jsxs,
            components: createMarkdownComponents({ labels, isExternal: false, maxImageHeight: imageHeightLimit }),
            passNode: true,
            tableCellAlignToStyle: false,
        })
        .processSync(markdown)

    return { content: file.result, toc }
}
