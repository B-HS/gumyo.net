import { Check } from 'lucide-react'
import type { FC } from 'react'
import remarkGfm from 'remark-gfm'
import remarkParse from 'remark-parse'
import { unified } from 'unified'
import { Markdown, type MarkdownProps } from '@sharpening/core/components/markdown'
import { cn } from '@sharpening/core/lib/cn'

const SMALL_CLASS = 'min-w-0 gap-2 text-xs [&>*]:mt-0 [&_:is(p,ul,ol)]:text-xs [&_:is(h1,h2,h3,h4,h5,h6)>a]:hidden'
const SIZE_CLASS = {
    page: '',
    chat: cn(SMALL_CLASS, '[&_:is(h1,h2,h3)]:text-sm [&_:is(h4,h5,h6)]:text-xs [&_:is(h1,h2,h3,h4,h5,h6)]:mt-3'),
    comment: cn(SMALL_CLASS, '[&_:is(h1,h2,h3,h4,h5,h6)]:text-xs'),
} as const satisfies Record<string, string>

export type AiChatMarkdownProps = {
    content: string
    labels: Required<Pick<NonNullable<MarkdownProps['labels']>, 'checked' | 'unchecked'>>
    /** `chat` is for an answer in a conversation, `comment` for a few words whose headings are no larger than the rest. */
    size?: keyof typeof SIZE_CLASS
    className?: string
}

const PARSER = unified().use(remarkParse).use(remarkGfm, { singleTilde: false }).freeze()

type BlockNode = ReturnType<typeof PARSER.parse>['children'][number]
type ListNode = Extract<BlockNode, { type: 'list' }>
type ListItemNode = ListNode['children'][number]

const ROOT_CLASS = 'sp-prose flex flex-col gap-3.5 text-sm leading-relaxed text-foreground'
const PART_CLASS = 'contents [&>*]:mt-0'
const FOLLOWING_PART_CLASS = '[&>:is(h1,h2,h3,h4,h5,h6):first-child]:mt-3'
const ITEM_PART_CLASS = '[&>*+*]:mt-2'
const LIST_CLASS = 'flex flex-col gap-1.5 ps-5 text-sm leading-relaxed'

const isList = (node: BlockNode): node is ListNode => node.type === 'list'

const splitAtLists = (nodes: readonly BlockNode[]) =>
    nodes.reduce<BlockNode[][]>((groups, node) => {
        const last = groups.at(-1)
        const isJoined = last !== undefined && !isList(node) && !last.some(isList)
        return isJoined ? [...groups.slice(0, -1), [...last, node]] : [...groups, [node]]
    }, [])

const readSource = (content: string, nodes: readonly BlockNode[]) => {
    const start = nodes[0]?.position?.start
    const indentSize = (start?.column ?? 1) - 1
    const [first, ...rest] = content.slice(start?.offset, nodes.at(-1)?.position?.end.offset).split('\n')
    return [first, ...rest.map((line) => line.slice(Math.min(indentSize, line.search(/[^ ]|$/))))].join('\n')
}

/**
 * Draws Markdown with the `Markdown` of Sharpening and only the lists here, because that one flattens nested lists and starts every numbered list at 1.
 * HTML stays text and unsafe addresses do not become links, as in `Markdown`. The caller has to remove images first.
 */
export const AiChatMarkdown: FC<AiChatMarkdownProps> = ({ content, labels, size = 'page', className }) => {
    const { children: nodes } = PARSER.parse(content)

    if (!nodes.some(isList)) return <Markdown content={content} labels={labels} className={cn(SIZE_CLASS[size], className)} />

    const renderBlocks = (blocks: readonly BlockNode[], isInItem: boolean) =>
        splitAtLists(blocks).map((group, index) => {
            const [node] = group
            if (node !== undefined && isList(node)) return renderList(node, index, isInItem)

            return (
                <Markdown
                    key={index}
                    content={readSource(content, group)}
                    labels={labels}
                    className={cn(PART_CLASS, isInItem ? ITEM_PART_CLASS : index > 0 && FOLLOWING_PART_CLASS)}
                />
            )
        })

    const renderItem = ({ checked, children }: ListItemNode, index: number) => {
        if (typeof checked !== 'boolean') return <li key={index}>{renderBlocks(children, true)}</li>

        return (
            <li key={index} className='-ms-5 flex list-none items-start gap-2'>
                <span
                    aria-hidden='true'
                    className={cn(
                        'mt-0.5 inline-flex size-4 shrink-0 items-center justify-center rounded-[var(--sp-radius-control)] border border-border',
                        checked ? 'border-primary bg-primary text-primary-foreground' : 'bg-card',
                    )}>
                    {checked ? <Check className='size-3' /> : null}
                </span>
                <div className={cn('min-w-0', checked && '[&>div>p]:text-muted-foreground [&>div>p]:line-through')}>
                    <span className='sr-only'>{`${checked ? labels.checked : labels.unchecked}: `}</span>
                    {renderBlocks(children, true)}
                </div>
            </li>
        )
    }

    const renderList = ({ ordered, start, children }: ListNode, key: number, isInItem: boolean) => {
        const listClass = cn(LIST_CLASS, ordered ? 'list-decimal' : 'list-disc', isInItem && 'mt-1.5')
        const items = children.map(renderItem)

        return ordered ? (
            <ol key={key} start={start ?? undefined} className={listClass}>
                {items}
            </ol>
        ) : (
            <ul key={key} className={listClass}>
                {items}
            </ul>
        )
    }

    return (
        <div data-slot='markdown' className={cn(ROOT_CLASS, SIZE_CLASS[size], className)}>
            {renderBlocks(nodes, false)}
        </div>
    )
}
