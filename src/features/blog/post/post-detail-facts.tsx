import type { FC, ReactNode } from 'react'
import { Typography } from '@sharpening/core/components/typography'
import { cn } from '@sharpening/core/lib/cn'
import type { PostDetail } from '@entities/post/post.schema'
import { getPostFacts, type PostFactsSource } from '@features/blog/post/get-post-facts'
import { TagList } from '@features/blog/tag-list/tag-list'
import { SITE_TRACK } from '@shared/constants/site-track'
import { FactTiles } from '@shared/ui/fact-tiles'

export type PostDetailFactsProps = {
    post: Pick<PostDetail, 'tags'> & PostFactsSource
    commentCountValue?: ReactNode
    className?: string
}

const FACT_LABEL = { written: 'WRITTEN', updated: 'UPDATED', reading: 'READING', comments: 'COMMENTS', tags: 'TAGS' } as const

const getTrackClassName = (index: number, lastIndex: number) => {
    if (index === lastIndex) return 'flex-1'

    return cn('shrink-0 border-e border-border', index === 0 ? SITE_TRACK.RAIL : SITE_TRACK.NAV_CELL)
}

export const PostDetailFacts: FC<PostDetailFactsProps> = ({ post, commentCountValue, className }) => {
    const facts = [
        ...getPostFacts(post, commentCountValue),
        ...(post.tags.length > 0 ? [{ key: 'tags' as const, value: <TagList tags={post.tags} /> }] : []),
    ]

    return (
        <FactTiles
            className={cn('flex min-w-0 items-stretch gap-0', className)}
            items={facts.map(({ key, value }, index) => ({
                id: key,
                label: (
                    <Typography asChild variant='eyebrow' className='font-mono'>
                        <span>{FACT_LABEL[key]}</span>
                    </Typography>
                ),
                value,
                className: getTrackClassName(index, facts.length - 1),
            }))}
        />
    )
}
