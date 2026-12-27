'use client'

import { Ban, Ellipsis, Flag, PenLine, Trash2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, type ReactNode, type RefObject, useRef, useState } from 'react'
import { Badge } from '@sharpening/core/components/badge'
import { Button } from '@sharpening/core/components/button'
import { canAcceptComment } from '@entities/trip/community/community.role'
import type { CommentView } from '@entities/trip/community/community.type'
import { CommentItem } from '@features/comment/comment-item'
import type { CommentContext } from '@features/trip/comment/comment-context'
import { CommentEditForm } from '@features/trip/comment/comment-edit-form'
import { PostAuthorName } from '@features/trip/post-author/post-author-name'
import { canManageContent, isAuthor } from '@shared/lib/content-permission'
import { formatKstDateTime, formatKstIso } from '@shared/lib/date'
import { ActionMenu } from '@shared/ui/action-menu'
import { Timestamp } from '@shared/ui/timestamp'
import { useFocusHandoff } from '@shared/ui/use-focus-handoff'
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
 * The edit form takes the place of the text, and closing it by keyboard moves the focus back to the button that opened it.
 */
export const CommentRow: FC<CommentRowProps> = ({
    comment,
    post,
    viewer,
    isReply = false,
    replyButtonRef,
    thread,
    onReplyClick,
    onAction,
    onEdit,
}) => {
    const editButtonRef = useRef<HTMLButtonElement>(null)
    const [isEditing, setIsEditing] = useState(false)

    const t = useTranslations('community')
    const formRef = useFocusHandoff(() => () => editButtonRef.current)
    const { author, body, createdAt, editedAt, id, isAccepted, isDeleted, parentId } = comment
    const isFormShown = isEditing && body !== null && isAuthor(viewer, author.id)
    const canReply = onReplyClick !== undefined && viewer !== null && !isDeleted && !isFormShown
    const canAccept = !isDeleted && canAcceptComment(viewer, post, { authorId: author.id, parentId, isAccepted })

    const handleEdit = async (nextBody: string) => {
        const isSaved = nextBody === body || (await onEdit(id, nextBody))
        if (isSaved) setIsEditing(false)
        return isSaved
    }

    const renderActions = () => {
        if (viewer === null || isDeleted || isFormShown) return null
        if (isAuthor(viewer, author.id))
            return (
                <>
                    <Button
                        ref={editButtonRef}
                        type='button'
                        variant='ghost'
                        size='icon-xs'
                        aria-label={t('comments.editTitle')}
                        onClick={() => setIsEditing(true)}>
                        <PenLine aria-hidden='true' />
                    </Button>
                    <Button
                        type='button'
                        variant='ghost'
                        size='icon-xs'
                        aria-label={t('comments.deleteTitle')}
                        onClick={() => onAction('delete', comment)}>
                        <Trash2 aria-hidden='true' />
                    </Button>
                </>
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

    const getText = () => (isDeleted ? t('counts.deletedComment') : (body ?? ''))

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
            timestamp={
                <>
                    <Timestamp value={createdAt} />
                    {editedAt === undefined ? null : (
                        <time dateTime={formatKstIso(editedAt)} title={formatKstDateTime(editedAt)}>
                            {t('post.edited')}
                        </time>
                    )}
                </>
            }
            badges={isAccepted ? <Badge variant='success'>{t('counts.accepted')}</Badge> : null}
            actions={renderActions()}
            footer={footer}
            thread={thread}
            isReply={isReply}
            isMuted={isDeleted}>
            {isFormShown ? (
                <div ref={formRef}>
                    <CommentEditForm commentId={id} body={body} onSubmit={handleEdit} onCancel={() => setIsEditing(false)} />
                </div>
            ) : (
                getText()
            )}
        </CommentItem>
    )
}
