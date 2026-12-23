import dayjs from 'dayjs'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { BoardBadge } from '@/features/community/board-badge'
import type { PostRowProps } from '@/features/community/post-row'
import { Link } from '@/i18n/navigation'
import { cn } from '@/shared/lib/utils'

const POST_LINE_DATE_FORMAT = 'MM-DD'

export const PostLine: FC<PostRowProps> = ({ post, showBoard = false }) => {
    const t = useTranslations('community.counts')

    return (
        <article className='relative flex h-9 items-center gap-3 bg-card px-3 transition-colors focus-within:bg-accent hover:bg-accent'>
            {showBoard && <BoardBadge kind={post.boardKind} />}
            <Link
                className='min-w-0 flex-1 truncate text-sm outline-none before:absolute before:inset-0 before:content-[""]'
                href={`/boards/${post.boardKey}/${post.id}`}>
                {post.title}
            </Link>
            <span className={cn('font-mono text-2xs tabular-nums', post.commentCount === 0 && 'text-muted-foreground')}>
                <span className='sr-only'>{t('comment')} </span>
                {post.commentCount}
            </span>
            <time className='font-mono text-2xs text-muted-foreground tabular-nums max-sm:hidden' dateTime={post.createdAt}>
                {dayjs(post.createdAt).format(POST_LINE_DATE_FORMAT)}
            </time>
        </article>
    )
}
