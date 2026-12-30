'use client'

import { Ellipsis, Forward, Reply, Star, Trash2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from '@sharpening/core/components/dropdown-menu'
import { Tooltip, TooltipContent, TooltipTrigger } from '@sharpening/core/components/tooltip'
import { cn } from '@sharpening/core/lib/cn'
import { MessageMenuItems, type MessageMenuItemsProps } from '@features/mail/message-actions/message-menu-items'

export type MessageActionCellsProps = Omit<MessageMenuItemsProps, 'onForward' | 'onDelete'> & {
    isStarred: boolean
    onReply: () => void
    onForward: () => void
    onDelete: () => void
    onStar?: () => void
}

const CELL_CLASS = 'border-s border-border'
const LABELED_CELL_CLASS = 'border-s border-border @sm:w-auto @sm:px-3'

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
            <Tooltip>
                <TooltipTrigger asChild>
                    <Button variant='ghost' size='bar-icon' aria-label={t('mail.reply')} className={LABELED_CELL_CLASS} onClick={onReply}>
                        <Reply aria-hidden='true' />
                        <span className='hidden @sm:inline'>{t('mail.reply')}</span>
                    </Button>
                </TooltipTrigger>
                <TooltipContent>{t('mail.reply')}</TooltipContent>
            </Tooltip>
            <Tooltip>
                <TooltipTrigger asChild>
                    <Button variant='ghost' size='bar-icon' aria-label={t('mail.forward')} className={LABELED_CELL_CLASS} onClick={onForward}>
                        <Forward aria-hidden='true' />
                        <span className='hidden @sm:inline'>{t('mail.forward')}</span>
                    </Button>
                </TooltipTrigger>
                <TooltipContent>{t('mail.forward')}</TooltipContent>
            </Tooltip>
            {onStar && (
                <Tooltip>
                    <TooltipTrigger asChild>
                        <Button
                            variant='ghost'
                            size='bar-icon'
                            aria-label={t('mail.star')}
                            aria-pressed={isStarred}
                            className={CELL_CLASS}
                            onClick={onStar}>
                            <Star aria-hidden='true' fill={isStarred ? 'currentColor' : 'none'} className={cn(isStarred && 'text-signal')} />
                        </Button>
                    </TooltipTrigger>
                    <TooltipContent>{isStarred ? t('mail.unstar') : t('mail.star')}</TooltipContent>
                </Tooltip>
            )}
            <Tooltip>
                <TooltipTrigger asChild>
                    <Button
                        variant='ghost'
                        size='bar-icon'
                        aria-label={t('common.delete')}
                        className={cn(CELL_CLASS, 'text-destructive')}
                        onClick={onDelete}>
                        <Trash2 aria-hidden='true' />
                    </Button>
                </TooltipTrigger>
                <TooltipContent>{t('common.delete')}</TooltipContent>
            </Tooltip>
            {onMarkUnread && (
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button
                            variant='ghost'
                            size='bar-icon'
                            aria-label={t('mail.moreActions')}
                            className={cn(CELL_CLASS, 'data-[state=open]:bg-muted')}>
                            <Ellipsis aria-hidden='true' />
                        </Button>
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
