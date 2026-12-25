'use client'

import type { FC } from 'react'
import type { AdminCommentRecord } from '@entities/post-comment/post-comment.schema'
import { QuickView, type QuickViewProps } from '@features/gumyo/quick-view/quick-view'
import { StatusBadge } from '@features/gumyo/status-badge/status-badge'
import { UserCell } from '@features/gumyo/user-cell/user-cell'
import { PlainText } from '@shared/ui/plain-text'
import { Timestamp } from '@shared/ui/timestamp'
import { createArticleHref, getAuthorName, getCommentStatus, getPostTitle, SECRET_NOTE } from '@widgets/gumyo/comment-list/comment-label'

type CommentQuickViewProps = Pick<QuickViewProps, 'isOpen' | 'onOpenChange'> & {
    comment: AdminCommentRecord
    blogOrigin: string
    canOpenUsers: boolean
}

export const CommentQuickView: FC<CommentQuickViewProps> = ({ comment, blogOrigin, canOpenUsers, ...props }) => {
    const { commentId, postId, postTitle, userId, userEmail, isSecret, createdAt, updatedAt } = comment
    const title = getPostTitle(postTitle)

    return (
        <QuickView
            {...props}
            title={`댓글 ${commentId}`}
            description='댓글 전문과 정보'
            items={[
                {
                    id: 'post',
                    label: '글',
                    value:
                        postTitle === null ? (
                            title
                        ) : (
                            <a
                                href={createArticleHref(blogOrigin, postId)}
                                target='_blank'
                                rel='noopener noreferrer'
                                className='underline underline-offset-4'>
                                {title}
                            </a>
                        ),
                },
                { id: 'author', label: '작성자', value: getAuthorName(comment) },
                ...(userEmail === null
                    ? []
                    : [
                          {
                              id: 'email',
                              label: '이메일',
                              value: (
                                  <span className='inline-flex'>
                                      <UserCell userId={userId} email={userEmail} canOpenUsers={canOpenUsers} />
                                  </span>
                              ),
                          },
                      ]),
                { id: 'status', label: '상태', value: <StatusBadge {...getCommentStatus(comment)} /> },
                { id: 'created', label: '쓴 시각', value: <Timestamp value={createdAt} /> },
                { id: 'updated', label: '고친 시각', value: updatedAt === createdAt ? '고치지 않음' : <Timestamp value={updatedAt} /> },
            ]}>
            <div className='flex flex-col gap-3 p-4'>
                {isSecret ? <p className='text-2xs text-muted-foreground'>{SECRET_NOTE}</p> : null}
                <PlainText className='text-sm leading-relaxed'>{comment.comment}</PlainText>
            </div>
        </QuickView>
    )
}
