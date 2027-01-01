import type { Element } from 'hast'
import type { Options as RehypeReactOptions } from 'rehype-react'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@sharpening/core/components/table'
import { cn } from '@sharpening/core/lib/cn'
import { TABLE_WRAPPER_CLASS_NAME } from '@features/markdown/markdown-class-name.constant'
import { MarkdownCodeBlock } from '@features/markdown/markdown-code-block'
import { MarkdownHeading } from '@features/markdown/markdown-heading'
import { MarkdownImageElement } from '@features/markdown/markdown-image-element'
import { MarkdownLink } from '@features/markdown/markdown-link'
import { MarkdownListItem } from '@features/markdown/markdown-list-item'
import { MarkdownQuote } from '@features/markdown/markdown-quote'
import { MarkdownTaskCheckbox } from '@features/markdown/markdown-task-checkbox'
import type { MarkdownLabels } from '@features/markdown/markdown.type'

type MarkdownComponentMap = NonNullable<RehypeReactOptions['components']>

type MarkdownComponentsOptions = { labels: MarkdownLabels; isExternal: boolean; maxImageHeight?: number }

const TABLE_ALIGN_CLASS_NAME: Partial<Record<string, string>> = {
    left: 'text-start',
    center: 'text-center',
    right: 'text-end',
}

const omitNode = <Props extends { node?: Element }>(props: Props) => {
    const elementProps = { ...props }
    delete elementProps.node

    return elementProps
}

const COMMON_COMPONENTS: MarkdownComponentMap = {
    h2: (props) => <MarkdownHeading {...omitNode(props)} as='h2' />,
    h3: (props) => <MarkdownHeading {...omitNode(props)} as='h3' />,
    h4: (props) => <MarkdownHeading {...omitNode(props)} as='h4' />,
    h5: (props) => <MarkdownHeading {...omitNode(props)} as='h5' />,
    h6: (props) => <MarkdownHeading {...omitNode(props)} as='h6' />,
    pre: MarkdownCodeBlock,
    blockquote: MarkdownQuote,
    li: MarkdownListItem,
    div: ({ className, ...props }) => (
        <div
            {...omitNode(props)}
            className={cn(className, className === TABLE_WRAPPER_CLASS_NAME && 'min-w-0 border border-border bg-card') || undefined}
        />
    ),
    table: (props) => <Table {...omitNode(props)} />,
    thead: (props) => <TableHeader {...omitNode(props)} />,
    tbody: (props) => <TableBody {...omitNode(props)} />,
    tfoot: (props) => <tfoot {...omitNode(props)} className='border-t border-border [&>tr:last-child]:border-b-0' />,
    caption: (props) => (
        <caption {...omitNode(props)} className='border-b border-border px-3 py-2 text-start text-xs leading-relaxed text-muted-foreground' />
    ),
    tr: (props) => <TableRow {...omitNode(props)} />,
    th: ({ align, ...props }) => <TableHead {...omitNode(props)} className={cn('normal-case', TABLE_ALIGN_CLASS_NAME[align ?? 'left'])} />,
    td: ({ align, ...props }) => (
        <TableCell {...omitNode(props)} className={cn('h-9 whitespace-normal [&_code]:whitespace-nowrap', TABLE_ALIGN_CLASS_NAME[align ?? 'left'])} />
    ),
    section: ({ node, ...props }) => (
        <section
            {...props}
            className={
                node?.properties.dataFootnotes === undefined
                    ? undefined
                    : 'mt-10 flex flex-col gap-2 border-t border-border pt-4 text-xs text-muted-foreground [&>p]:font-semibold [&>p]:text-foreground'
            }
        />
    ),
}

const componentsByOptions = new Map<string, MarkdownComponentMap>()

/**
 * Pairs body elements with components. The same options give the same map, so that a body rendered again keeps its images and copy buttons mounted.
 */
export const createMarkdownComponents = ({ labels, isExternal, maxImageHeight }: MarkdownComponentsOptions) => {
    const { checked, unchecked, imageFallback } = labels
    const key = JSON.stringify([isExternal, maxImageHeight, checked, unchecked, imageFallback])
    const current = componentsByOptions.get(key)
    if (current) return current

    const components: MarkdownComponentMap = {
        ...COMMON_COMPONENTS,
        a: (props) => <MarkdownLink {...props} isExternal={isExternal} />,
        img: (props) => <MarkdownImageElement {...props} fallbackLabel={imageFallback} maxHeight={maxImageHeight} />,
        input: (props) => <MarkdownTaskCheckbox {...props} labels={{ checked, unchecked }} />,
    }
    componentsByOptions.set(key, components)

    return components
}
