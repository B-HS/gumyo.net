import { MessageSquare } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Badge } from '@sharpening/core/components/badge'
import { cn } from '@sharpening/core/lib/cn'
import type { PostListItem } from '@entities/trip/community/community.type'
import { PostRow, type PostRowProps } from '@features/board/post-row'
import { BoardBadge } from '@features/trip/community/board-badge'
import { RatingBadge } from '@features/trip/community/rating-badge'
import { PostAuthorName } from '@features/trip/post-author/post-author-name'
import { Link } from '@shared/i18n/navigation'
import { formatKstDateTime } from '@shared/lib/date'
import { QNA_BOARD_KIND } from '@shared/trip/constants/community'
import { BOARDS_PATH } from '@shared/trip/constants/route'
import { EmptyState, type EmptyStateProps } from '@shared/ui/empty-state'
import { IconCount } from '@shared/ui/icon-count'
import { LIST_ROW_LINK_TITLE_SEPARATOR } from '@shared/ui/list-row-link.constant'
import { ListRow } from '@shared/ui/list-row'
import { RowList, type RowListProps } from '@shared/ui/row-list'
import { Timestamp } from '@shared/ui/timestamp'

export type PostListProps = Pick<RowListProps, 'label' | 'labelledBy' | 'hasClosingLine' | 'className'> &
    Pick<PostRowProps, 'headingTag'> & {
        posts: readonly PostListItem[]
        /** `row` is the 56px row of a board, `line` is the 36px row of a home section. */
        density?: 'row' | 'line'
        /** Set it on a list that mixes boards. */
        isBoardShown?: boolean
        /** Shown without posts. The size is `section` unless given. */
        empty: Omit<EmptyStateProps, 'className'>
    }

const getPostHref = ({ boardKey, id }: Pick<PostListItem, 'boardKey' | 'id'>) => `${BOARDS_PATH}/${boardKey}/${id}`

export const PostList: FC<PostListProps> = ({ posts, density = 'row', isBoardShown = false, empty, headingTag, className, ...listProps }) => {
    const t = useTranslations('community.counts')

    if (posts.length === 0) return <EmptyState size='section' {...empty} />

    if (density === 'line') {
        return (
            <RowList {...listProps} className={className}>
                {posts.map((post) => (
                    <ListRow
                        key={post.id}
                        href={getPostHref(post)}
                        title={post.title}
                        linkTitle={[post.title, formatKstDateTime(post.createdAt)].join(LIST_ROW_LINK_TITLE_SEPARATOR)}
                        linkComponent={Link}
                        leading={isBoardShown ? <BoardBadge kind={post.boardKind} /> : null}
                        trailing={
                            <>
                                <RatingBadge rating={post.rating} />
                                <IconCount label={t('comment')} value={post.commentCount} icon={<MessageSquare />} />
                                <Timestamp value={post.createdAt} format='date' className='max-sm:hidden' />
                            </>
                        }
                    />
                ))}
            </RowList>
        )
    }

    return (
        <RowList {...listProps} className={cn('@container/ledger break-keep', className)}>
            {posts.map((post) => (
                <PostRow
                    key={post.id}
                    href={getPostHref(post)}
                    title={post.title}
                    excerpt={post.excerpt}
                    publishedAt={post.createdAt}
                    hasTime
                    headingTag={headingTag}
                    linkComponent={Link}
                    author={<PostAuthorName author={post.author} />}
                    badges={
                        <>
                            {isBoardShown ? <BoardBadge kind={post.boardKind} /> : null}
                            {post.boardKind === QNA_BOARD_KIND && post.hasAcceptedComment ? (
                                <Badge variant='secondary' className='shrink-0'>
                                    {t('accepted')}
                                </Badge>
                            ) : null}
                            <RatingBadge rating={post.rating} />
                        </>
                    }
                    counts={{
                        views: { label: t('view'), value: post.viewCount },
                        likes: { label: t('like'), value: post.likeCount },
                        comments: { label: t('comment'), value: post.commentCount },
                    }}
                />
            ))}
        </RowList>
    )
}
