'use client'

import type { FC } from 'react'
import type { AdminPostListItem } from '@entities/post/post-admin.schema'
import { POST_STATUS_LABEL } from '@entities/post/post-status.constant'
import { QuickView, type QuickViewProps } from '@features/gumyo/quick-view/quick-view'
import { CountText } from '@shared/ui/count-text'
import { TagBadges } from '@shared/ui/tag-badges'
import { Timestamp } from '@shared/ui/timestamp'
import { getPostState, getPostTitle, NO_CATEGORY_LABEL } from '@widgets/gumyo/post-list/post-label.constant'

type PostQuickViewProps = Pick<QuickViewProps, 'isOpen' | 'onOpenChange'> & { post: AdminPostListItem }

export const PostQuickView: FC<PostQuickViewProps> = ({ post, ...props }) => (
    <QuickView
        {...props}
        title={getPostTitle(post)}
        description='글 요약'
        items={[
            {
                id: 'status',
                label: '상태',
                value: [POST_STATUS_LABEL[getPostState(post)], ...(post.hasDraft ? [POST_STATUS_LABEL.revising] : [])].join(', '),
            },
            { id: 'category', label: '카테고리', value: post.categoryName ?? NO_CATEGORY_LABEL },
            { id: 'published', label: '공개일', value: post.publishedAt ? <Timestamp value={post.publishedAt} /> : '없음' },
            { id: 'updated', label: '고친 시각', value: <Timestamp value={post.updatedAt} /> },
            { id: 'views', label: '조회 수', value: <CountText value={post.views} /> },
            { id: 'comments', label: '댓글 수', value: <CountText value={post.commentCount} /> },
        ]}>
        {post.excerpt === '' ? null : <p className='px-3.5 py-3 text-xs leading-relaxed wrap-anywhere'>{post.excerpt}</p>}
        {post.tags.length > 0 ? (
            <TagBadges label='태그' tags={post.tags.map(({ tagId, tag }) => ({ id: tagId.toString(), label: tag }))} className='px-3.5 py-3' />
        ) : null}
    </QuickView>
)
