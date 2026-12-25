import { Bookmark } from 'lucide-react'
import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'

type BookmarkPlaceholderProps = { className?: string }

/** Keeps the place of the bookmark button where the visitor cannot use it. It takes no focus, so Tab does not stop on every row. */
export const BookmarkPlaceholder: FC<BookmarkPlaceholderProps> = ({ className }) => (
    <span
        aria-hidden='true'
        data-slot='bookmark-placeholder'
        className={cn('flex h-full w-10 shrink-0 items-center justify-center text-muted-foreground/40', className)}>
        <Bookmark className='size-3.5' />
    </span>
)
