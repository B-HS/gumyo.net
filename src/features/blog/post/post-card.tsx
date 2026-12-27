import Link from 'next/link'
import type { FC } from 'react'
import { Badge } from '@sharpening/core/components/badge'
import { Marker } from '@sharpening/core/components/marker'
import { Typography } from '@sharpening/core/components/typography'
import { cn } from '@sharpening/core/lib/cn'
import type { PostListItem } from '@entities/post/post.schema'
import { TagList } from '@features/blog/tag-list/tag-list'
import { createArticlePath } from '@shared/blog/constants/article-path'
import { CountText } from '@shared/ui/count-text'
import { Timestamp } from '@shared/ui/timestamp'

type PostCardProps = {
    post: PostListItem
    titleTag?: 'h2' | 'h3'
    className?: string
}

const CARD_HOVER_TINT_CLASS = 'hover:bg-[color-mix(in_oklab,var(--sp-muted)_35%,var(--sp-card))]'
const CARD_NOTICE_TINT_CLASS = 'bg-[color-mix(in_oklab,var(--sp-muted)_25%,var(--sp-card))]'

export const PostCard: FC<PostCardProps> = ({ post, titleTag: TitleTag = 'h3', className }) => (
    <li className={cn('flex min-w-0', className)}>
        <article
            data-slot='post-card'
            className={cn(
                'flex min-w-0 flex-1 flex-col justify-between bg-card transition-colors duration-150 ease-standard',
                CARD_HOVER_TINT_CLASS,
                post.isNotice && CARD_NOTICE_TINT_CLASS,
                post.isHide && '*:opacity-50',
            )}>
            <Link
                href={createArticlePath(post.postId)}
                prefetch={false}
                className='flex flex-1 flex-col gap-2 p-4 outline-none focus-visible:opacity-100 focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset'>
                <header className='flex items-center justify-between gap-2'>
                    <div className='flex min-w-0 items-center gap-2'>
                        {post.categoryName ? (
                            <Badge variant={post.isNotice ? 'signal' : 'secondary'} className='min-w-0'>
                                <span className='truncate'>{post.categoryName}</span>
                            </Badge>
                        ) : null}
                        {post.isNotice ? <Marker tone='signal' label='NOTICE' className='shrink-0' /> : null}
                        {post.isPublished ? null : (
                            <Badge variant='warning' className='shrink-0'>
                                초안
                            </Badge>
                        )}
                        {post.isHide ? (
                            <Badge variant='outline' className='shrink-0'>
                                숨김
                            </Badge>
                        ) : null}
                    </div>
                    <div className='flex shrink-0 items-center gap-2'>
                        <CountText value={post.readingMinutes} unit='분' />
                        <Timestamp value={post.publishedAt ?? post.updatedAt} format='date' />
                    </div>
                </header>
                <Typography asChild variant='h3' className='line-clamp-2'>
                    <TitleTag>{post.title}</TitleTag>
                </Typography>
                {post.excerpt ? (
                    <Typography variant='body' className='line-clamp-2 text-muted-foreground'>
                        {post.excerpt}
                    </Typography>
                ) : null}
            </Link>
            {post.tags.length > 0 ? (
                <footer className='border-t border-border bg-muted/20 px-4 py-2'>
                    <TagList variant='text' tags={post.tags} />
                </footer>
            ) : null}
        </article>
    </li>
)
