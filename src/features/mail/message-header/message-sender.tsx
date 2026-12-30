'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Avatar, AvatarFallback, AvatarImage } from '@sharpening/core/components/avatar'
import { getSenderName } from '@entities/mailbox/get-sender-name'
import type { EmailAddress, MailboxMessageDetail } from '@entities/mailbox/mailbox.schema'
import { getInitials } from '@shared/lib/get-initials'
import { getFaviconUrl } from '@shared/mail/lib/favicon'
import { Timestamp } from '@shared/ui/timestamp'

export type MessageSenderProps = {
    message: Pick<MailboxMessageDetail, 'fromAddress' | 'toAddresses' | 'ccAddresses' | 'receivedAt' | 'sentAt'>
}

const formatAddressList = (addresses: EmailAddress[]) => addresses.map(({ name, address }) => name || address).join(', ')

/** Sender, recipients and date of a message. It has no wrapper, so the parent is a flex row. */
export const MessageSender: FC<MessageSenderProps> = ({ message }) => {
    const t = useTranslations('mail')

    const senderName = getSenderName(message) ?? t('unknownSender')
    const senderEmail = message.fromAddress?.address ?? ''
    const date = message.receivedAt ?? message.sentAt

    return (
        <>
            <Avatar aria-hidden='true' className='size-8 shrink-0'>
                <AvatarImage src={getFaviconUrl(senderEmail) ?? undefined} alt='' />
                <AvatarFallback>{getInitials(senderName)}</AvatarFallback>
            </Avatar>
            <span className='flex min-w-0 flex-1 flex-col gap-0.5'>
                <span className='flex min-w-0 items-baseline gap-2 overflow-hidden'>
                    <span className='max-w-full shrink-0 truncate text-sm leading-normal font-medium text-foreground'>{senderName}</span>
                    {senderEmail && senderEmail !== senderName && (
                        <span className='min-w-0 truncate text-xs leading-normal text-muted-foreground'>{senderEmail}</span>
                    )}
                </span>
                {message.toAddresses.length > 0 && (
                    <span className='text-xs wrap-anywhere text-muted-foreground'>
                        <span className='text-foreground'>{t('to')}</span> {formatAddressList(message.toAddresses)}
                    </span>
                )}
                {message.ccAddresses.length > 0 && (
                    <span className='text-xs wrap-anywhere text-muted-foreground'>
                        <span className='text-foreground'>{t('cc')}</span> {formatAddressList(message.ccAddresses)}
                    </span>
                )}
            </span>
            {date && <Timestamp value={date} />}
        </>
    )
}
