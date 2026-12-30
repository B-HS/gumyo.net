'use client'

import type { FC } from 'react'
import { Collapsible, CollapsibleContent } from '@sharpening/core/components/collapsible'
import { Typography } from '@sharpening/core/components/typography'
import { cn } from '@sharpening/core/lib/cn'
import type { TocItem } from '@features/markdown/toc.type'
import { CollapsibleBar } from '@shared/ui/collapsible-bar'
import { CountText } from '@shared/ui/count-text'

export type PostTocCollapsibleProps = {
    items: readonly TocItem[]
    className?: string
}

const MIN_ITEM_COUNT = 2
const INDENT_CLASS_NAME = ['ps-3.5', 'ps-7', 'ps-10.5'] as const

/**
 * Table of contents above the body. It hides only where `ScrollbarToc` is shown, which is a wide screen without touch.
 */
export const PostTocCollapsible: FC<PostTocCollapsibleProps> = ({ items, className }) => {
    if (items.length < MIN_ITEM_COUNT) return null

    const baseLevel = Math.min(...items.map(({ level }) => level))

    return (
        <Collapsible data-slot='post-toc' className={cn('flex min-w-0 flex-col bg-card lg:not-pointer-coarse:hidden', className)}>
            <CollapsibleBar>
                <Typography asChild variant='eyebrow' className='shrink-0 font-mono'>
                    <span>CONTENTS</span>
                </Typography>
                <span>목차</span>
                <CountText value={items.length} />
            </CollapsibleBar>
            <CollapsibleContent>
                <nav aria-label='목차'>
                    <ol className='flex flex-col border-t border-border'>
                        {items.map(({ id, text, level }) => {
                            const indent = Math.min(level - baseLevel, INDENT_CLASS_NAME.length - 1)

                            return (
                                <li key={id} className='border-b border-border last:border-b-0'>
                                    <a
                                        href={`#${id}`}
                                        className={cn(
                                            'flex min-w-0 py-2 pe-3.5 text-xs leading-normal transition-colors outline-none hover:bg-muted/60 focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset',
                                            INDENT_CLASS_NAME[indent],
                                            indent === 0 && 'font-medium',
                                            indent < INDENT_CLASS_NAME.length - 1 ? 'text-foreground' : 'text-muted-foreground',
                                        )}>
                                        <span className='min-w-0 truncate'>{text}</span>
                                    </a>
                                </li>
                            )
                        })}
                    </ol>
                </nav>
            </CollapsibleContent>
        </Collapsible>
    )
}
