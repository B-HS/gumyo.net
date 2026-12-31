import { Link2 } from 'lucide-react'
import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { formatLinkHost } from '@shared/lib/format-link-host'

export type BookmarkCardProps = {
    /** An absolute address that was checked with `isSafeLinkUrl`. */
    url: string
    title: string | null
    description: string | null
    className?: string
}

/** A page of the web in a long card: its title, what it is about and where it is. */
export const BookmarkCard: FC<BookmarkCardProps> = ({ url, title, description, className }) => {
    const host = formatLinkHost(url)

    return (
        <a
            href={url}
            target='_blank'
            rel='noopener noreferrer nofollow'
            data-slot='bookmark-card'
            className={cn(
                'flex min-w-0 flex-1 flex-col gap-0.5 px-3 py-2 hover:bg-muted/60 focus-visible:outline-1 focus-visible:-outline-offset-1 focus-visible:outline-ring',
                className,
            )}>
            <span className='truncate text-xs leading-5 font-medium'>{title || host}</span>
            {description ? <span className='line-clamp-2 text-2xs leading-4 text-muted-foreground'>{description}</span> : null}
            <span className='flex min-w-0 items-center gap-1.5 text-2xs leading-4 text-muted-foreground'>
                <Link2 aria-hidden='true' className='size-3 shrink-0' />
                <span className='truncate'>{host}</span>
            </span>
        </a>
    )
}
