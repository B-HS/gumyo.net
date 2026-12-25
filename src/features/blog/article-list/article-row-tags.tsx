import type { FC } from 'react'
import type { PostTagRef } from '@entities/post/post.schema'
import { TagList } from '@features/blog/tag-list/tag-list'

const VISIBLE_TAG_COUNT = 3

type ArticleRowTagsProps = { tags: readonly PostTagRef[] }

export const ArticleRowTags: FC<ArticleRowTagsProps> = ({ tags }) => {
    const hiddenCount = tags.length - VISIBLE_TAG_COUNT

    return (
        <div className='hidden w-56 shrink-0 items-baseline gap-2.5 @min-[64rem]/ledger:flex'>
            {tags.length > 0 ? <TagList variant='text' tags={tags.slice(0, VISIBLE_TAG_COUNT)} className='flex-nowrap [&_a]:truncate' /> : null}
            {hiddenCount > 0 ? (
                <span className='shrink-0 font-mono text-3xs text-muted-foreground tabular-nums'>
                    <span aria-hidden='true'>+{hiddenCount}</span>
                    <span className='sr-only'>태그 {hiddenCount}개 더</span>
                </span>
            ) : null}
        </div>
    )
}
