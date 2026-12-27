import Link from 'next/link'
import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import type { PostTagRef } from '@entities/post/post.schema'
import { buildArticleListHref } from '@features/blog/article-list/build-article-list-href'
import { TagBadges } from '@shared/ui/tag-badges'

type TagListProps = {
    tags: readonly (PostTagRef & { postCount?: number })[]
    variant?: 'badge' | 'text'
    isPreview?: boolean
    className?: string
}

const LIST_LABEL = '태그'
const TEXT_CLASS_NAME = 'min-w-0 font-mono text-3xs wrap-anywhere text-muted-foreground'

const createTagHref = (tagId: number) => buildArticleListHref({ tagIds: [tagId], isNoticeOnly: false, page: 1 })

export const TagList: FC<TagListProps> = ({ tags, variant = 'badge', isPreview = false, className }) => {
    if (variant === 'badge')
        return (
            <TagBadges
                label={LIST_LABEL}
                tags={tags.map(({ tagId, tag, postCount }) => ({
                    id: String(tagId),
                    label: tag,
                    href: isPreview ? undefined : createTagHref(tagId),
                    count: postCount,
                }))}
                className={className}
            />
        )

    return (
        <ul data-slot='tag-list' aria-label={LIST_LABEL} className={cn('flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1', className)}>
            {tags.map(({ tagId, tag }) => (
                <li key={tagId} className='flex min-w-0'>
                    {isPreview ? (
                        <span className={TEXT_CLASS_NAME}>#{tag}</span>
                    ) : (
                        <Link
                            href={createTagHref(tagId)}
                            prefetch={false}
                            className={cn(
                                TEXT_CLASS_NAME,
                                'transition-colors outline-none hover:text-foreground focus-visible:ring-1 focus-visible:ring-ring',
                            )}>
                            #{tag}
                        </Link>
                    )}
                </li>
            ))}
        </ul>
    )
}
