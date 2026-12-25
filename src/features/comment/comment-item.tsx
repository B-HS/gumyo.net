import type { FC, PropsWithChildren, ReactNode } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { COMMENT_REPLY_INDENT_CLASS } from '@features/comment/comment-layout.constant'
import { PlainText } from '@shared/ui/plain-text'

export type CommentItemProps = PropsWithChildren<{
    avatar: ReactNode
    author: ReactNode
    timestamp: ReactNode
    badges?: ReactNode
    actions?: ReactNode
    footer?: ReactNode
    thread?: ReactNode
    isReply?: boolean
    isMuted?: boolean
    className?: string
}>

/**
 * One comment as a list item. A string child is drawn as the comment text, any other child replaces it, such as the edit form.
 * `thread` goes below the comment in the same list item: the reply form, then a list of `isReply` items.
 */
export const CommentItem: FC<CommentItemProps> = ({
    avatar,
    author,
    timestamp,
    badges,
    actions,
    footer,
    thread,
    isReply = false,
    isMuted = false,
    className,
    children,
}) => (
    <li data-slot='comment-item' className={cn('flex min-w-0 flex-col', className)}>
        <article className={cn('flex min-w-0 gap-3 border-b border-border p-4', isReply && COMMENT_REPLY_INDENT_CLASS)}>
            {avatar}
            <div className='flex min-w-0 flex-1 flex-col gap-2'>
                <div className='flex min-w-0 items-start justify-between gap-3'>
                    <div className='flex min-w-0 flex-col gap-1'>
                        <div className='flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-xs leading-normal'>
                            <div className='flex min-w-0 font-semibold text-foreground *:min-w-0 *:truncate [&>a:hover]:underline'>
                                {typeof author === 'string' ? <span>{author}</span> : author}
                            </div>
                            {badges}
                        </div>
                        <div className='flex min-w-0 flex-wrap items-center gap-x-1.5 text-2xs leading-normal text-muted-foreground'>{timestamp}</div>
                    </div>
                    {actions ? <div className='flex shrink-0 items-center gap-1 pointer-coarse:gap-5'>{actions}</div> : null}
                </div>
                {typeof children === 'string' ? (
                    <PlainText className={cn('text-xs leading-relaxed', isMuted ? 'text-muted-foreground' : 'text-foreground')}>{children}</PlainText>
                ) : (
                    children
                )}
                {footer ? (
                    <div className='flex min-w-0 flex-wrap items-center gap-2 has-[>[data-variant=ghost]:first-child]:-ms-2.25'>{footer}</div>
                ) : null}
            </div>
        </article>
        {thread}
    </li>
)
