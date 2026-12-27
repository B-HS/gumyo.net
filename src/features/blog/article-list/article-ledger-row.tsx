import type { FC } from 'react'
import { Badge } from '@sharpening/core/components/badge'
import { Marker } from '@sharpening/core/components/marker'
import type { PostListItem } from '@entities/post/post.schema'
import { ArticleRowTags } from '@features/blog/article-list/article-row-tags'
import { createArticlePath, createEditPath, createPreviewPath } from '@shared/blog/constants/article-path'
import { CountText } from '@shared/ui/count-text'
import { LedgerRow } from '@shared/ui/ledger-row'
import { Timestamp } from '@shared/ui/timestamp'

const getRowHref = ({ postId, status, hasDraft, isHide }: PostListItem) => {
    if (status !== 'published' || hasDraft) return createEditPath(postId)
    return isHide ? createPreviewPath(postId) : createArticlePath(postId)
}

type ArticleLedgerRowProps = { post: PostListItem }

export const ArticleLedgerRow: FC<ArticleLedgerRowProps> = ({ post }) => {
    const { title, excerpt, match, status, publishedAt, updatedAt, categoryName, isNotice, isHide, hasDraft, tags, readingMinutes } = post
    const scheduledAt = status === 'scheduled' ? publishedAt : null

    return (
        <LedgerRow
            hasExcerptLine
            href={getRowHref(post)}
            prefetch={false}
            title={title}
            excerpt={match?.excerpt ?? excerpt}
            publishedAt={publishedAt ?? updatedAt}
            isNotice={isNotice}
            meta={categoryName}
            badges={
                <>
                    {isNotice ? <Marker tone='signal' label='NOTICE' className='shrink-0' /> : null}
                    {status === 'draft' ? (
                        <Badge variant='warning' className='shrink-0'>
                            초안
                        </Badge>
                    ) : null}
                    {scheduledAt ? (
                        <Badge variant='success' className='shrink-0'>
                            예약 <Timestamp value={scheduledAt} className='text-current' />
                        </Badge>
                    ) : null}
                    {hasDraft ? (
                        <Badge variant='secondary' className='shrink-0'>
                            작업본
                        </Badge>
                    ) : null}
                    {isHide ? (
                        <Badge variant='outline' className='shrink-0'>
                            숨김
                        </Badge>
                    ) : null}
                </>
            }
            cells={
                <>
                    <ArticleRowTags tags={tags} />
                    <CountText value={readingMinutes} unit='분' className='w-12 text-end' />
                </>
            }
            className={isHide ? '*:opacity-50' : undefined}
        />
    )
}
