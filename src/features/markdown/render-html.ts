import 'server-only'
import { Fragment, jsx, jsxs } from 'react/jsx-runtime'
import rehypeExternalLinks from 'rehype-external-links'
import rehypeParse from 'rehype-parse'
import rehypeReact from 'rehype-react'
import rehypeSanitize from 'rehype-sanitize'
import rehypeSlug from 'rehype-slug'
import { unified } from 'unified'
import { createMarkdownComponents } from '@features/markdown/markdown-components'
import { EXTERNAL_LINK_OPTIONS, MARKDOWN_SANITIZE_SCHEMA } from '@features/markdown/markdown-sanitize-schema.constant'
import type { MarkdownLabels } from '@features/markdown/markdown.type'
import { createRehypeBodySteps } from '@features/markdown/rehype-body-steps'
import { rehypeFlattenBlocks } from '@features/markdown/rehype-flatten-blocks'
import { rehypeNormalizeCode } from '@features/markdown/rehype-normalize-code'
import { rehypeNormalizeSource } from '@features/markdown/rehype-normalize-source'
import { rehypeResolveSourceUrls } from '@features/markdown/rehype-resolve-source-urls'
import { rehypeRestoreInlineCode } from '@features/markdown/rehype-restore-inline-code'
import { rehypeSplitInlineWrappers } from '@features/markdown/rehype-split-inline-wrappers'
import type { TocItem } from '@features/markdown/toc.type'

type RenderHtmlOptions = { labels: MarkdownLabels; baseUrl?: string }

/**
 * Sanitizes HTML written elsewhere and returns React nodes with the heading outline.
 * @param html - raw body from the source site
 * @param options - `labels`: texts of the body. `baseUrl`: address of the source page, for its relative links and images
 */
export const renderHtml = (html: string, { labels, baseUrl }: RenderHtmlOptions) => {
    let toc: TocItem[] = []

    const file = unified()
        .use(rehypeParse, { fragment: true })
        .use(rehypeRestoreInlineCode)
        .use(rehypeNormalizeCode)
        .use(rehypeNormalizeSource)
        .use(rehypeSplitInlineWrappers)
        .use(rehypeFlattenBlocks)
        .use(rehypeSlug)
        .use(rehypeResolveSourceUrls, baseUrl)
        .use(rehypeExternalLinks, EXTERNAL_LINK_OPTIONS)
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
            components: createMarkdownComponents({ labels, isExternal: true }),
            passNode: true,
            tableCellAlignToStyle: false,
        })
        .processSync(html)

    return { content: file.result, toc }
}
