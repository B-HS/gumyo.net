import type { FC } from 'react'
import { Checkbox } from '@sharpening/core/components/checkbox'
import { cn } from '@sharpening/core/lib/cn'
import type { MemoBlockRow } from '@entities/memo/body/body-rows'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'

type BlockViewProps = {
    row: MemoBlockRow
    checkboxLabel: string
    /** Stands in for a block without text, such as an image. */
    unsupportedLabel: string
}

const INDENT_PX = 24
const MAX_INDENT_DEPTH = 8
const TOP_HEADING_LEVEL = 1
const TEXT_CLASS = 'min-w-0 flex-1 text-sm leading-6 whitespace-pre-wrap wrap-anywhere'
const TEXT_TYPES: readonly string[] = ['paragraph', 'details', 'tab']

const BlockContent: FC<BlockViewProps> = ({ row: { block, order }, checkboxLabel, unsupportedLabel }) => {
    const { type, text, isChecked = false, props } = block

    switch (type) {
        case 'heading':
            return (
                <h3
                    className={cn(
                        'mt-3 leading-snug font-semibold tracking-tight whitespace-pre-wrap wrap-anywhere',
                        props.level === TOP_HEADING_LEVEL ? 'border-b border-border pb-1.5 text-lg' : 'text-sm',
                    )}>
                    {text}
                </h3>
            )
        case 'taskItem':
            return (
                <div className='flex items-start gap-2'>
                    <span className='flex h-6 items-center'>
                        <Checkbox checked={isChecked} disabled className='disabled:opacity-100' aria-label={checkboxLabel} />
                    </span>
                    <p className={cn(TEXT_CLASS, isChecked && 'text-muted-foreground line-through')}>{text}</p>
                </div>
            )
        case 'bulletListItem':
        case 'orderedListItem':
            return (
                <div className='flex items-start gap-2'>
                    <span aria-hidden='true' className='flex h-6 min-w-4 shrink-0 items-center font-mono text-2xs text-muted-foreground tabular-nums'>
                        {order === null ? <span className='size-1 bg-muted-foreground' /> : `${order}.`}
                    </span>
                    <p className={TEXT_CLASS}>{text}</p>
                </div>
            )
        case 'blockquote':
        case 'callout':
            return (
                <p className='border border-s-4 border-border bg-muted/30 px-3 py-2 text-xs leading-5 whitespace-pre-wrap text-muted-foreground wrap-anywhere'>
                    {text}
                </p>
            )
        case 'codeBlock':
            return (
                <ScrollFrame orientation='horizontal' className='border border-border bg-muted/30'>
                    <pre className='w-max min-w-full px-3 py-2 font-mono text-xs leading-5'>{text}</pre>
                </ScrollFrame>
            )
        case 'horizontalRule':
            return (
                <div className='flex h-6 items-center'>
                    <hr className='h-px flex-1 border-0 bg-border' />
                </div>
            )
        default:
            return text !== '' || TEXT_TYPES.includes(type) ? (
                <p className={cn(TEXT_CLASS, 'min-h-6')}>{text}</p>
            ) : (
                <p className='border border-dashed border-border px-3 py-2 text-2xs text-muted-foreground'>{unsupportedLabel}</p>
            )
    }
}

export const BlockView: FC<BlockViewProps> = (props) => (
    <div style={{ paddingInlineStart: `${Math.min(props.row.depth, MAX_INDENT_DEPTH) * INDENT_PX}px` }}>
        <BlockContent {...props} />
    </div>
)
