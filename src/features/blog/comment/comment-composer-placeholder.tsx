import type { FC } from 'react'
import { Skeleton } from '@sharpening/core/components/skeleton'
import { cn } from '@sharpening/core/lib/cn'
import { COMMENT_COMPOSER_CLASS } from '@features/comment/comment-layout.constant'

export const CommentComposerPlaceholder: FC = () => (
    <div aria-hidden='true' data-slot='comment-composer-placeholder' className={cn('flex flex-col gap-2.5', COMMENT_COMPOSER_CLASS)}>
        <Skeleton className='h-24 w-full' />
        <div className='flex h-7 items-center gap-3'>
            <Skeleton className='h-4 w-24' />
            <Skeleton className='ms-auto h-3 w-16' />
            <Skeleton className='h-7 w-14' />
        </div>
    </div>
)
