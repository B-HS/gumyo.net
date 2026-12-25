'use client'

import { Ban, Ellipsis, Flag, Trash2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC, ReactNode, RefObject } from 'react'
import { Badge } from '@sharpening/core/components/badge'
import { Button } from '@sharpening/core/components/button'
import { canAcceptComment } from '@entities/trip/community/community.role'
import type { CommentView } from '@entities/trip/community/community.type'
import { CommentItem } from '@features/comment/comment-item'
import type { CommentContext } from '@features/trip/comment/comment-context'
import { PostAuthorName } from '@features/trip/post-author/post-author-name'
import { canManageContent, isAuthor } from '@shared/lib/content-permission'
import { ActionMenu } from '@shared/ui/action-menu'
import { Timestamp } from '@shared/ui/timestamp'
import { UserAvatar } from '@shared/ui/user-avatar'

export type CommentRowProps = CommentContext & {
    comment: CommentView
    isReply?: boolean
    replyButtonRef?: RefObject<HTMLButtonElement | null>
    thread?: ReactNode
    onReplyClick?: () => void
}

/**
 * One comment with the actions its reader may use. A deleted comment has none and only holds its replies together.
 */
export const CommentRow: FC<CommentRowProps> = ({ comment, post, viewer, isReply = false, replyButtonRef, thread, onReplyClick, onAction }) => {
    const t = useTranslations('community')
    const { author, body, createdAt, isAccepted, isDeleted, parentId } = comment
    const canReply = onReplyClick !== undefined && viewer !== null && !isDeleted
    const canAccept = !isDeleted && canAcceptComment(viewer, post, { authorId: author.id, parentId, isAccepted })

    const renderActions = () => {
        if (viewer === null || isDeleted) return null
        if (isAuthor(viewer, author.id))
            return (
                <Button
                    type='button'
                    variant='ghost'
                    size='icon-xs'
                    aria-label={t('comments.deleteTitle')}
                    onClick={() => onAction('delete', comment)}>
                    <Trash2 aria-hidden='true' />
                </Button>
            )

        return (
            <ActionMenu
                contentClassName='min-w-40'
                items={[
                    { key: 'report', label: t('moderation.report'), icon: <Flag />, onSelect: () => onAction('report', comment) },
                    { key: 'block', label: t('comments.block'), icon: <Ban />, onSelect: () => onAction('block', comment) },
                    ...(canManageContent(viewer, author.id)
                        ? [
                              {
                                  key: 'delete',
                                  label: t('comments.delete'),
                                  icon: <Trash2 />,
                                  isDestructive: true,
                                  onSelect: () => onAction('delete', comment),
                              },
                          ]
                        : []),
                ]}
                trigger={
                    <Button type='button' variant='ghost' size='icon-xs' aria-label={`${t('comments.manage')}: ${author.name}`}>
                        <Ellipsis aria-hidden='true' />
                    </Button>
                }
            />
        )
    }

    const footer =
        canReply || canAccept ? (
            <>
                {canReply ? (
                    <Button
                        ref={replyButtonRef}
                        type='button'
                        variant='ghost'
                        size='xs'
                        className='text-muted-foreground hover:text-foreground'
                        onClick={onReplyClick}>
                        {t('comments.reply')}
                    </Button>
                ) : null}
                {canAccept ? (
                    <Button type='button' variant='outline' size='xs' onClick={() => onAction('accept', comment)}>
                        {t('comments.accept')}
                    </Button>
                ) : null}
            </>
        ) : null

    return (
        <CommentItem
            avatar={<UserAvatar name={author.name} avatarUrl={author.image} />}
            author={<PostAuthorName author={author} />}
            timestamp={<Timestamp value={createdAt} />}
            badges={isAccepted ? <Badge variant='success'>{t('counts.accepted')}</Badge> : null}
            actions={renderActions()}
            footer={footer}
            thread={thread}
            isReply={isReply}
            isMuted={isDeleted}>
            {isDeleted ? t('counts.deletedComment') : (body ?? '')}
        </CommentItem>
    )
}
