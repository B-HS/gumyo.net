import type { Element } from 'hast'
import { toString } from 'hast-util-to-string'
import rehypeAutolinkHeadings from 'rehype-autolink-headings'
import type { PluggableList } from 'unified'
import { formatLabel } from '@sharpening/core/lib/labels'
import { rehypeCollectToc } from '@features/markdown/rehype-collect-toc'
import { rehypeDemoteHeadings } from '@features/markdown/rehype-demote-headings'
import { rehypeResolveHashLinks } from '@features/markdown/rehype-resolve-hash-links'
import { rehypeStrikeFinishedTasks } from '@features/markdown/rehype-strike-finished-tasks'
import { rehypeUnwrapImages } from '@features/markdown/rehype-unwrap-images'
import { rehypeWrapTables } from '@features/markdown/rehype-wrap-tables'
import type { TocItem } from '@features/markdown/toc.type'

type RehypeBodyStepsOptions = { headingLinkLabel: string; onCollectToc: (toc: TocItem[]) => void }

export const createRehypeBodySteps = ({ headingLinkLabel, onCollectToc }: RehypeBodyStepsOptions): PluggableList => [
    rehypeResolveHashLinks,
    rehypeDemoteHeadings,
    [
        rehypeAutolinkHeadings,
        {
            behavior: 'append',
            content: [],
            properties: (heading: Readonly<Element>) => ({
                dataHeadingLink: true,
                ariaLabel: formatLabel(headingLinkLabel, { heading: toString(heading).trim() }),
            }),
        },
    ],
    [rehypeCollectToc, { onCollect: onCollectToc }],
    rehypeWrapTables,
    rehypeUnwrapImages,
    rehypeStrikeFinishedTasks,
]
