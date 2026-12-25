import type { FC, ReactNode } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { COMMENT_COMPOSER_CLASS } from '@features/comment/comment-layout.constant'

export type CommentSignInPromptProps = { title: string; description?: string; action: ReactNode; className?: string }

export const CommentSignInPrompt: FC<CommentSignInPromptProps> = ({ title, description, action, className }) => (
    <div
        data-slot='comment-sign-in-prompt'
        className={cn('flex min-w-0 flex-col items-start justify-center gap-3', COMMENT_COMPOSER_CLASS, className)}>
        <div className='flex min-w-0 flex-col gap-1'>
            <p className='text-xs leading-normal font-medium text-foreground'>{title}</p>
            {description ? <p className='text-2xs leading-relaxed text-muted-foreground'>{description}</p> : null}
        </div>
        {action}
    </div>
)
