'use client'

import { Ellipsis, Reply, Star } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from '@sharpening/core/components/dropdown-menu'
import { Tooltip, TooltipContent, TooltipTrigger } from '@sharpening/core/components/tooltip'
import { cn } from '@sharpening/core/lib/cn'
import type { MailboxMessageDetail } from '@entities/mailbox/mailbox.schema'
import { MessageMenuItems, type MessageMenuItemsProps } from '@features/mail/message-actions/message-menu-items'
import { MessageSender } from '@features/mail/message-header/message-sender'

export type MessageHeaderProps = MessageMenuItemsProps & {
    message: MailboxMessageDetail
    onReply?: () => void
    onStar?: () => void
    onCollapse?: () => void
}

/**
 * Head of an open message. With `onCollapse` it is the head of one message in a thread: the sender folds the message and the actions follow it.
 * Without it the subject is shown and the actions are left to `DetailBar`.
 */
export const MessageHeader: FC<MessageHeaderProps> = ({
    message,
    onReply,
    onForward,
    onDelete,
    onStar,
    onCollapse,
    onMarkUnread,
    onArchive,
    onMoveToSpam,
    onMove,
    onSendToMemo,
    moveTargets,
}) => {
    const t = useTranslations('mail')

    if (!onCollapse) {
        return (
            <div className='border-b border-border'>
                <h2 className='px-4 pt-4 pb-3 text-lg leading-snug font-semibold wrap-anywhere text-foreground'>
                    {message.subject ?? t('noSubject')}
                </h2>
                <div className='flex items-start gap-3 px-4 pb-3'>
                    <MessageSender message={message} />
                </div>
            </div>
        )
    }

    const hasMenu = !!(onForward || onDelete || onMarkUnread || onArchive || onMoveToSpam || onMove)

    return (
        <div className='flex items-start gap-1 border-b border-border px-4 py-3'>
            <button
                type='button'
                aria-expanded
                onClick={onCollapse}
                className='flex min-w-0 flex-1 items-start gap-3 text-start focus-visible:-outline-offset-1'>
                <MessageSender message={message} />
            </button>
            <div className='flex shrink-0 items-center gap-0 pointer-coarse:gap-4'>
                {onStar && (
                    <Tooltip>
                        <TooltipTrigger asChild>
                            <Button variant='ghost' size='icon-sm' aria-label={t('star')} aria-pressed={message.isStarred} onClick={onStar}>
                                <Star
                                    aria-hidden='true'
                                    fill={message.isStarred ? 'currentColor' : 'none'}
                                    className={cn(message.isStarred && 'text-signal')}
                                />
                            </Button>
                        </TooltipTrigger>
                        <TooltipContent>{message.isStarred ? t('unstar') : t('star')}</TooltipContent>
                    </Tooltip>
                )}
                {onReply && (
                    <Tooltip>
                        <TooltipTrigger asChild>
                            <Button variant='ghost' size='icon-sm' aria-label={t('reply')} onClick={onReply}>
                                <Reply aria-hidden='true' />
                            </Button>
                        </TooltipTrigger>
                        <TooltipContent>{t('reply')}</TooltipContent>
                    </Tooltip>
                )}
                {hasMenu && (
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button variant='ghost' size='icon-sm' aria-label={t('moreActions')} className='data-[state=open]:bg-muted'>
                                <Ellipsis aria-hidden='true' />
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align='end' className='w-52'>
                            <MessageMenuItems
                                onForward={onForward}
                                onDelete={onDelete}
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
            </div>
        </div>
    )
}
