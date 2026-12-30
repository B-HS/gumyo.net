'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { type FC, useEffect, useEffectEvent } from 'react'
import { Collapsible, CollapsibleContent } from '@sharpening/core/components/collapsible'
import { Skeleton } from '@sharpening/core/components/skeleton'
import { cn } from '@sharpening/core/lib/cn'
import { fetchMailboxAttachment } from '@entities/mailbox/mailbox-attachment.api'
import { useMarkMessagesRead } from '@entities/mailbox/mailbox-message.mutation'
import { mailboxMessageQueryOptions } from '@entities/mailbox/mailbox-message.query'
import type { MailboxMessage } from '@entities/mailbox/mailbox.schema'
import { MessageBody } from '@features/mail/message-body/message-body'
import { MessageHeader } from '@features/mail/message-header/message-header'
import { ReceivedAttachments } from '@features/mail/received-attachments/received-attachments'
import { ThreadRow } from '@features/mail/thread-row/thread-row'
import { MailLoadError } from '@shared/mail/ui/mail-load-error'
import { LoadingRegion } from '@shared/ui/loading-region'
import { useMessageActions } from '@widgets/mail/message-detail/use-message-actions'
import { useSendToMemo } from '@widgets/mail/message-detail/use-send-to-memo'

export type ThreadMessageProps = {
    message: MailboxMessage
    isExpanded: boolean
    onExpand: () => void
    onCollapse: () => void
    onReply: (messageId: number) => void
    onForward: (messageId: number) => void
    onDelete: (messageId: number) => void
    onStar: (messageId: number, isStarred: boolean) => void
    isLast?: boolean
}

/** One message of a thread. Its body is read when it is opened. */
export const ThreadMessage: FC<ThreadMessageProps> = ({
    message,
    isExpanded,
    onExpand,
    onCollapse,
    onReply,
    onForward,
    onDelete,
    onStar,
    isLast = false,
}) => {
    const t = useTranslations()
    const { data: detail, isError, isFetching, refetch } = useQuery(mailboxMessageQueryOptions(isExpanded ? message.id : undefined))
    const markRead = useMarkMessagesRead()
    const messageActions = useMessageActions(message)
    const { onSendToMemo, memoDialog } = useSendToMemo(message)
    const lastItemClass = isLast ? 'border-b-0' : undefined
    const openedId = detail?.id

    const markOpenedRead = useEffectEvent(() => {
        if (detail && !detail.isRead) markRead.mutate([detail.id])
    })

    useEffect(() => {
        markOpenedRead()
    }, [openedId])

    const renderContent = () => {
        if (detail) {
            return (
                <>
                    <MessageHeader
                        message={detail}
                        onReply={() => onReply(detail.id)}
                        onForward={() => onForward(detail.id)}
                        onDelete={() => onDelete(detail.id)}
                        onStar={() => onStar(detail.id, detail.isStarred)}
                        onCollapse={onCollapse}
                        onSendToMemo={onSendToMemo}
                        {...messageActions}
                    />
                    <MessageBody
                        htmlContent={detail.bodyHtml}
                        textContent={detail.bodyText}
                        attachments={detail.attachments}
                        messageId={detail.id}
                        fetchAttachment={fetchMailboxAttachment}
                    />
                    <ReceivedAttachments
                        attachments={detail.attachments}
                        messageId={detail.id}
                        htmlContent={detail.bodyHtml}
                        fetchAttachment={fetchMailboxAttachment}
                    />
                </>
            )
        }
        if (isError) return <MailLoadError title={t('mail.messageLoadError')} onRetry={() => refetch()} isRetrying={isFetching} />
        return (
            <LoadingRegion label={t('common.loading')} className='flex flex-col gap-4 px-4 py-3'>
                <div aria-hidden='true' className='flex items-start gap-3'>
                    <Skeleton className='size-8 shrink-0' />
                    <div className='flex min-w-0 flex-1 flex-col gap-1.5 pt-0.5'>
                        <Skeleton className='h-3.5 w-32 max-w-full' />
                        <Skeleton className='h-3 w-48 max-w-full' />
                    </div>
                </div>
                <Skeleton aria-hidden='true' className='h-24 w-full' />
            </LoadingRegion>
        )
    }

    return (
        <div data-thread-item={message.id}>
            <Collapsible open={isExpanded}>
                {!isExpanded && <ThreadRow message={message} onExpand={onExpand} className={lastItemClass} />}
                <CollapsibleContent className={cn('border-b border-border data-[state=closed]:hidden', lastItemClass)}>
                    {renderContent()}
                </CollapsibleContent>
            </Collapsible>
            {memoDialog}
        </div>
    )
}
