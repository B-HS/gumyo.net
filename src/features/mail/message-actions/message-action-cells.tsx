'use client'

import { Ellipsis, Forward, Reply, Star, Trash2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from '@sharpening/core/components/dropdown-menu'
import { cn } from '@sharpening/core/lib/cn'
import { MessageMenuItems, type MessageMenuItemsProps } from '@features/mail/message-actions/message-menu-items'
import { BarIconButton } from '@shared/ui/bar-icon-button'

export type MessageActionCellsProps = Omit<MessageMenuItemsProps, 'onForward' | 'onDelete'> & {
    isStarred: boolean
    onReply: () => void
    onForward: () => void
    onDelete: () => void
    onStar?: () => void
}

const LABELED_CELL_CLASS = '@sm:w-auto @sm:px-3'

/** Action cells of one message for the end of `DetailBar`. The menu cell needs `onMarkUnread`. */
export const MessageActionCells: FC<MessageActionCellsProps> = ({
    isStarred,
    onReply,
    onForward,
    onDelete,
    onStar,
    onMarkUnread,
    onArchive,
    onMoveToSpam,
    onMove,
    onSendToMemo,
    moveTargets,
}) => {
    const t = useTranslations()

    return (
        <>
            <BarIconButton
                label={t('mail.reply')}
                text={<span className='hidden @sm:inline'>{t('mail.reply')}</span>}
                className={LABELED_CELL_CLASS}
                onClick={onReply}>
                <Reply aria-hidden='true' />
            </BarIconButton>
            <BarIconButton
                label={t('mail.forward')}
                text={<span className='hidden @sm:inline'>{t('mail.forward')}</span>}
                className={LABELED_CELL_CLASS}
                onClick={onForward}>
                <Forward aria-hidden='true' />
            </BarIconButton>
            {onStar && (
                <BarIconButton label={t('mail.star')} aria-pressed={isStarred} onClick={onStar}>
                    <Star aria-hidden='true' fill={isStarred ? 'currentColor' : 'none'} className={cn(isStarred && 'text-signal')} />
                </BarIconButton>
            )}
            <BarIconButton label={t('common.delete')} className='text-destructive hover:text-destructive' onClick={onDelete}>
                <Trash2 aria-hidden='true' />
            </BarIconButton>
            {onMarkUnread && (
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <BarIconButton label={t('mail.moreActions')}>
                            <Ellipsis aria-hidden='true' />
                        </BarIconButton>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align='end' className='w-52'>
                        <MessageMenuItems
                            onMarkUnread={onMarkUnread}
                            onArchive={onArchive}
                            onMoveToSpam={onMoveToSpam}
                            onMove={onMove}
                            onSendToMemo={onSendToMemo}
                            moveTargets={moveTargets}
                        />
                    </DropdownMenuContent>
                </DropdownMenu>
            )}
        </>
    )
}
