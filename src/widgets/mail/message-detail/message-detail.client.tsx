'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { type FC, type ReactNode, useEffect, useEffectEvent, useRef, useState } from 'react'
import { Button } from '@sharpening/core/components/button'
import { fetchMailboxAttachment } from '@entities/mailbox/mailbox-attachment.api'
import { useDeleteMessages, useMarkMessagesRead, useStarMessages, useUnstarMessages } from '@entities/mailbox/mailbox-message.mutation'
import { mailboxMessageQueryOptions, mailboxThreadQueryOptions } from '@entities/mailbox/mailbox-message.query'
import type { MailboxMessage } from '@entities/mailbox/mailbox.schema'
import { MailEmpty } from '@features/mail/mail-empty/mail-empty'
import { DetailBar, type DetailBarProps } from '@features/mail/message-actions/detail-bar'
import { MessageActionCells } from '@features/mail/message-actions/message-action-cells'
import { MessageBody } from '@features/mail/message-body/message-body'
import { MessageHeader } from '@features/mail/message-header/message-header'
import { MessageSkeleton } from '@features/mail/message-header/message-skeleton'
import { ReceivedAttachments } from '@features/mail/received-attachments/received-attachments'
import { REDUCED_MOTION_MEDIA_QUERY } from '@shared/constants/media-query'
import { MailLoadError } from '@shared/mail/ui/mail-load-error'
import { ScrollThumb } from '@shared/mail/ui/scroll-thumb'
import { ThreadMessage } from '@widgets/mail/message-detail/thread-message.client'
import { useMessageActions } from '@widgets/mail/message-detail/use-message-actions'
import { useSendToMemo } from '@widgets/mail/message-detail/use-send-to-memo'

export type ReplyTarget = {
    messageId: number
    fromAddress: string | undefined
}

export type MessageDetailProps = Pick<DetailBarProps, 'isSinglePane' | 'onBack'> & {
    messageId: number | undefined
    onReply: (messageId: number) => void
    onForward: (messageId: number) => void
    onReplyTargetChange?: (target: ReplyTarget | null) => void
    onCompose?: () => void
    onDeleted?: (messageId: number) => void
}

type OpenedThread = { threadId: string; messageId: number }

const MIN_THREAD_LENGTH = 2

const getScrollBehavior = () => (window.matchMedia(REDUCED_MOTION_MEDIA_QUERY).matches ? 'auto' : 'smooth')

const getTime = ({ receivedAt, sentAt }: MailboxMessage) => new Date(receivedAt ?? sentAt ?? '').getTime()

/** Opened message, or its whole thread when it has two messages or more. `onReplyTargetChange` gets the last message of the thread, and `null` outside a thread. */
export const MessageDetail: FC<MessageDetailProps> = ({
    messageId,
    onReply,
    onForward,
    onReplyTargetChange,
    onCompose,
    onDeleted,
    isSinglePane,
    onBack,
}) => {
    const scrollRef = useRef<HTMLDivElement>(null)
    const autoReadIdRef = useRef<number>(undefined)
    const openedRef = useRef<Partial<Pick<MessageDetailProps, 'messageId' | 'onDeleted'>>>({})

    const [openedThread, setOpenedThread] = useState<OpenedThread | null>(null)
    const [expandedIds, setExpandedIds] = useState<ReadonlySet<number>>(new Set())
    const [scrollTarget, setScrollTarget] = useState<{ messageId: number } | null>(null)
    const [deletedId, setDeletedId] = useState<number>()

    const t = useTranslations('mail')
    const activeId = messageId === deletedId ? undefined : messageId
    const { data: message, isLoading, isFetching, isError, refetch } = useQuery(mailboxMessageQueryOptions(activeId))
    const { data: threadMessages = [] } = useQuery(mailboxThreadQueryOptions(message?.accountId, message?.threadId))
    const markRead = useMarkMessagesRead()
    const deleteMessages = useDeleteMessages()
    const starMessages = useStarMessages()
    const unstarMessages = useUnstarMessages()
    const messageActions = useMessageActions(message)
    const { onSendToMemo, memoDialog } = useSendToMemo(message)

    const threadId = threadMessages.length >= MIN_THREAD_LENGTH ? message?.threadId : undefined
    const sortedMessages = threadId ? threadMessages.toSorted((a, b) => getTime(a) - getTime(b)) : []
    const lastMessage = sortedMessages.at(-1)
    const lastMessageId = lastMessage?.id
    const lastSender = lastMessage?.fromAddress?.address
    const isAllExpanded = sortedMessages.every(({ id }) => expandedIds.has(id))
    const openedId = message?.id

    if (deletedId !== undefined && deletedId !== messageId) setDeletedId(undefined)

    if (threadId && openedId !== undefined && (openedThread?.threadId !== threadId || openedThread.messageId !== openedId)) {
        const keptIds = openedThread?.threadId === threadId ? expandedIds : sortedMessages.filter(({ isRead }) => !isRead).map(({ id }) => id)
        setOpenedThread({ threadId, messageId: openedId })
        setExpandedIds(new Set([...keptIds, openedId]))
        setScrollTarget({ messageId: openedId })
    }
    if (!threadId && openedThread) setOpenedThread(null)

    const handleStar = (id: number, isStarred: boolean) => (isStarred ? unstarMessages : starMessages).mutate([id])

    const handleDelete = async (id: number) => {
        try {
            await deleteMessages.mutateAsync([id])
        } catch {
            return
        }
        const opened = openedRef.current
        if (opened.messageId !== id) return
        setDeletedId(id)
        opened.onDeleted?.(id)
    }

    const handleExpand = (id: number) => {
        setExpandedIds((ids) => new Set(ids).add(id))
        setScrollTarget({ messageId: id })
    }

    const handleCollapse = (id: number) => setExpandedIds((ids) => new Set([...ids].filter((expandedId) => expandedId !== id)))

    const handleToggleAll = () => setExpandedIds(new Set((isAllExpanded ? sortedMessages.slice(-1) : sortedMessages).map(({ id }) => id)))

    const markOpenedRead = useEffectEvent(() => {
        if (!message || message.isRead || threadId || autoReadIdRef.current === message.id) return
        autoReadIdRef.current = message.id
        markRead.mutate([message.id])
    })

    useEffect(() => {
        openedRef.current = { messageId, onDeleted }
        return () => {
            openedRef.current = {}
        }
    }, [messageId, onDeleted])

    useEffect(() => {
        if (!scrollTarget) return
        const item = scrollRef.current?.querySelector(`[data-thread-item="${scrollTarget.messageId}"]`)
        item?.scrollIntoView({ behavior: getScrollBehavior(), block: 'start' })
    }, [scrollTarget])

    useEffect(() => {
        onReplyTargetChange?.(lastMessageId === undefined ? null : { messageId: lastMessageId, fromAddress: lastSender })
    }, [lastMessageId, lastSender, onReplyTargetChange])

    useEffect(() => {
        markOpenedRead()
    }, [openedId, threadId])

    const renderPane = (content: ReactNode, bar?: Pick<DetailBarProps, 'children' | 'actions'>) => (
        <>
            <DetailBar isSinglePane={isSinglePane} onBack={onBack} {...bar} />
            {content}
        </>
    )

    const renderScrollArea = (key: string | number, content: ReactNode) => (
        <div key={key} className='relative min-h-0 flex-1'>
            <div ref={scrollRef} className='h-full overflow-y-auto scrollbar-none'>
                {content}
            </div>
            <ScrollThumb containerRef={scrollRef} />
        </div>
    )

    if (isLoading) return renderPane(<MessageSkeleton className='min-h-0 flex-1 overflow-hidden' />)
    if (isError && !message) return renderPane(<MailLoadError title={t('messageLoadError')} onRetry={() => refetch()} isRetrying={isFetching} />)
    if (!message) return renderPane(<MailEmpty type='no-selection' onCompose={onCompose} />)

    if (threadId) {
        return renderPane(
            renderScrollArea(
                threadId,
                <>
                    <h2 className='border-b border-border px-4 pt-4 pb-3 text-lg leading-snug font-semibold wrap-anywhere text-foreground'>
                        {message.subject ?? t('noSubject')}
                    </h2>
                    {sortedMessages.map((threadMessage) => (
                        <ThreadMessage
                            key={threadMessage.id}
                            message={threadMessage}
                            isLast={threadMessage.id === lastMessageId}
                            isExpanded={expandedIds.has(threadMessage.id)}
                            onExpand={() => handleExpand(threadMessage.id)}
                            onCollapse={() => handleCollapse(threadMessage.id)}
                            onReply={onReply}
                            onForward={onForward}
                            onDelete={handleDelete}
                            onStar={handleStar}
                        />
                    ))}
                </>,
            ),
            {
                children: (
                    <span className='truncate text-xs leading-normal text-muted-foreground tabular-nums'>
                        {t('thread.messagesCount', { count: sortedMessages.length })}
                    </span>
                ),
                actions: (
                    <Button variant='ghost' size='bar-sm' className='border-s border-border' onClick={handleToggleAll}>
                        {isAllExpanded ? t('thread.collapseAll') : t('thread.expandAll')}
                    </Button>
                ),
            },
        )
    }

    return renderPane(
        renderScrollArea(
            message.id,
            <>
                <MessageHeader message={message} />
                <MessageBody
                    htmlContent={message.bodyHtml}
                    textContent={message.bodyText}
                    attachments={message.attachments}
                    messageId={message.id}
                    fetchAttachment={fetchMailboxAttachment}
                />
                <ReceivedAttachments
                    attachments={message.attachments}
                    messageId={message.id}
                    htmlContent={message.bodyHtml}
                    fetchAttachment={fetchMailboxAttachment}
                />
                {memoDialog}
            </>,
        ),
        {
            actions: (
                <MessageActionCells
                    isStarred={message.isStarred}
                    onReply={() => onReply(message.id)}
                    onForward={() => onForward(message.id)}
                    onDelete={() => handleDelete(message.id)}
                    onStar={() => handleStar(message.id, message.isStarred)}
                    onSendToMemo={onSendToMemo}
                    {...messageActions}
                />
            ),
        },
    )
}
