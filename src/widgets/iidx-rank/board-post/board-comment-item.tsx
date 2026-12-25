'use client'

import { Ellipsis } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import type { Comment } from '@entities/iidx-rank/board/board.dto'
import { CommentItem } from '@features/comment/comment-item'
import { BoardDeleteButton } from '@features/iidx-rank/board-delete-button/board-delete-button'
import { Timestamp } from '@shared/ui/timestamp'
import { UserAvatar } from '@shared/ui/user-avatar'
import { BoardAuthorName } from '@widgets/iidx-rank/board-post/board-author-name'
import { BoardManageMenu } from '@widgets/iidx-rank/board-post/board-manage-menu'

export type BoardCommentItemProps = {
    comment: Comment
    onBlock?: () => Promise<boolean>
    onDelete?: () => Promise<boolean>
}

export const BoardCommentItem: FC<BoardCommentItemProps> = ({ comment, onBlock, onDelete }) => {
    const t = useTranslations('board')
    const { author, content, createdAt } = comment

    const renderActions = () => {
        if (onBlock)
            return (
                <BoardManageMenu
                    authorName={author.name}
                    deleteLabel={t('commentDelete')}
                    deleteTitle={t('commentDeleteConfirmTitle')}
                    onBlock={onBlock}
                    onDelete={onDelete}
                    trigger={
                        <Button type='button' variant='ghost' size='icon-xs' aria-label={t('commentMenu')}>
                            <Ellipsis aria-hidden='true' />
                        </Button>
                    }
                />
            )
        if (!onDelete) return null

        return <BoardDeleteButton label={t('commentDelete')} confirmTitle={t('commentDeleteConfirmTitle')} onDelete={onDelete} />
    }

    return (
        <CommentItem
            avatar={<UserAvatar name={author.name} avatarUrl={author.avatarUrl} />}
            author={<BoardAuthorName author={author} />}
            timestamp={<Timestamp value={createdAt} />}
            actions={renderActions()}>
            {content}
        </CommentItem>
    )
}
