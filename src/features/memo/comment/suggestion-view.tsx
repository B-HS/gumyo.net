import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import type { MemoSuggestion } from '@entities/memo/comment/comment.schema'

const LINE_CLASS = 'border-s-2 px-2 py-1 text-xs leading-relaxed whitespace-pre-wrap wrap-anywhere no-underline'

/** What somebody wants to change: what is there now, and what should be there. */
export const SuggestionView: FC<{ suggestion: MemoSuggestion }> = ({ suggestion: { type, before, text, markdown } }) => {
    const after = text ?? markdown ?? ''

    return (
        <div data-slot='suggestion' className='flex min-w-0 flex-col gap-1'>
            {type === 'insert' || !before ? null : (
                <del className={cn(LINE_CLASS, 'border-destructive bg-destructive/10 text-muted-foreground line-through')}>{before}</del>
            )}
            {type === 'delete' || after === '' ? null : <ins className={cn(LINE_CLASS, 'border-success bg-success/10')}>{after}</ins>}
        </div>
    )
}
