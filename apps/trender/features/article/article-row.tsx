'use client'

import { CheckCheck } from 'lucide-react'
import Link from 'next/link'
import type { FC } from 'react'
import { useMarkViewed, useViewedIds } from '@entities/article/article.client'
import type { ArticleListItem } from '@entities/article/article.repo'
import { useMe } from '@entities/auth/auth.client'
import { BookmarkButton } from '@features/common/bookmark-button'
import { VENDOR_LABEL } from '@lib/constants'
import { formatKstDateTime } from '@lib/date'
import { cn, decodeEntities, sourceBadges } from '@lib/utils'

type ArticleRowProps = { article: ArticleListItem }

export const ArticleRow: FC<ArticleRowProps> = ({ article }) => {
    const { data: me } = useMe()
    const { data: viewedIds = [] } = useViewedIds()
    const markViewed = useMarkViewed()
    const vendorLabel = article.vendor && VENDOR_LABEL[article.vendor]
    const sourceName = sourceBadges(article.sourceName).join(' ')
    const isViewed = !!me?.user && viewedIds.includes(article.id)

    return (
        <article className='relative flex min-w-0 flex-col gap-1 py-2.5 ps-3 pe-11 transition-colors hover:bg-muted/50'>
            <p className='flex min-w-0 items-center gap-2 text-2xs whitespace-nowrap text-muted-foreground'>
                {vendorLabel && <span className='font-medium text-foreground'>{vendorLabel}</span>}
                {sourceName !== vendorLabel && <span className='truncate'>{sourceName}</span>}
                <time className='font-mono tabular-nums'>{formatKstDateTime(article.publishedAt)}</time>
                {isViewed && (
                    <span className='flex items-center gap-0.5'>
                        <CheckCheck className='size-3' />
                        읽음
                    </span>
                )}
            </p>
            <Link
                href={`/article/${article.id}`}
                prefetch={false}
                onClick={() => me?.user && markViewed.mutate(article.id)}
                className={cn(
                    'line-clamp-2 text-sm font-medium after:absolute after:inset-0 after:me-10',
                    isViewed && 'font-normal text-muted-foreground',
                )}>
                {decodeEntities(article.title)}
            </Link>
            <BookmarkButton targetType='article' targetId={article.id} className='absolute inset-e-0 top-0 h-10' />
        </article>
    )
}
