'use client'

import { Paperclip } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Avatar, AvatarFallback, AvatarImage } from '@sharpening/core/components/avatar'
import { cn } from '@sharpening/core/lib/cn'
import { getSenderName } from '@entities/mailbox/get-sender-name'
import type { MailboxMessage } from '@entities/mailbox/mailbox.schema'
import { getFaviconUrl } from '@shared/mail/lib/favicon'
import { formatRelativeTime } from '@shared/mail/lib/format-date'
import { sanitizeSnippet } from '@shared/mail/lib/sanitize-snippet'

export type ThreadRowProps = {
    message: MailboxMessage
    onExpand: () => void
    className?: string
}

/** Folded message of a thread. Pressing it opens the message. */
export const ThreadRow: FC<ThreadRowProps> = ({ message, onExpand, className }) => {
    const t = useTranslations('mail')
    const locale = useLocale()

    const senderName = getSenderName(message) ?? t('unknownSender')
    const date = message.receivedAt ?? message.sentAt

    return (
        <button
            type='button'
            aria-expanded={false}
            onClick={onExpand}
            className={cn(
                'flex h-11 w-full items-center gap-3 border-b border-border bg-card px-4 text-start transition-colors duration-150 hover:bg-muted/60 focus-visible:-outline-offset-1',
                className,
            )}>
            <Avatar aria-hidden='true' className='size-6 shrink-0'>
                <AvatarImage src={getFaviconUrl(message.fromAddress?.address ?? '') ?? undefined} alt='' />
                <AvatarFallback>{senderName.charAt(0).toUpperCase()}</AvatarFallback>
            </Avatar>
            <span
                className={cn('max-w-40 shrink-0 truncate text-xs leading-normal text-foreground', message.isRead ? 'font-medium' : 'font-semibold')}>
                {senderName}
            </span>
            <span className='min-w-0 flex-1 truncate text-xs leading-normal text-muted-foreground'>
                {message.snippet ? sanitizeSnippet(message.snippet) : ''}
            </span>
            {message.hasAttachments && (
                <Paperclip role='img' aria-label={t('search.filterHasAttachment')} className='size-3.5 shrink-0 text-muted-foreground' />
            )}
            {date && (
                <time dateTime={date} className='shrink-0 text-2xs text-muted-foreground tabular-nums'>
                    {formatRelativeTime(date, locale)}
                </time>
            )}
        </button>
    )
}
