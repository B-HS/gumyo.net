import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import type { CommentView } from '@/entities/community/community.type'
import { AuthorChip } from '@/features/community/author-chip'
import { Badge } from '@sharpening/core/components/badge'
import { CellButton } from '@/shared/ui/cell-button'

export type CommentItemView = CommentView & {
    canManage: boolean
    canAccept: boolean
}

export type CommentItemProps = {
    comment: CommentItemView
    onDelete: () => void
    onAccept: () => void
    onReply?: () => void
    onReport?: () => void
    onBlock?: () => void
}

export const CommentItem: FC<CommentItemProps> = ({ comment, onDelete, onAccept, onReply, onReport, onBlock }) => {
    const t = useTranslations('community')
    const hasActions =
        !comment.isDeleted && (onReply !== undefined || comment.canAccept || comment.canManage || onReport !== undefined || onBlock !== undefined)

    return (
        <article className='flex flex-col gap-px bg-seam'>
            <div className='flex flex-col gap-1 bg-card p-3'>
                <div className='flex flex-wrap items-center gap-1.5 font-mono text-2xs text-muted-foreground'>
                    <AuthorChip author={comment.author} createdAt={comment.createdAt} />
                    {comment.isAccepted && <Badge variant='secondary'>{t('counts.accepted')}</Badge>}
                </div>
                {comment.isDeleted ? (
                    <p className='text-sm text-muted-foreground italic'>{t('counts.deletedComment')}</p>
                ) : (
                    <p className='text-sm break-keep whitespace-pre-wrap'>{comment.body}</p>
                )}
            </div>
            {hasActions && (
                <div className='flex flex-wrap items-stretch gap-px bg-seam'>
                    {onReply !== undefined && (
                        <CellButton type='button' onClick={onReply}>
                            {t('comments.reply')}
                        </CellButton>
                    )}
                    {comment.canAccept && (
                        <CellButton type='button' tone='primary' onClick={onAccept}>
                            {t('comments.accept')}
                        </CellButton>
                    )}
                    {onReport !== undefined && (
                        <CellButton type='button' onClick={onReport}>
                            {t('moderation.report')}
                        </CellButton>
                    )}
                    {onBlock !== undefined && (
                        <CellButton type='button' onClick={onBlock}>
                            {t('moderation.block')}
                        </CellButton>
                    )}
                    {comment.canManage && (
                        <CellButton type='button' tone='destructive' onClick={onDelete}>
                            {t('comments.delete')}
                        </CellButton>
                    )}
                    <div aria-hidden className='min-w-0 flex-1 bg-background' />
                </div>
            )}
        </article>
    )
}
