'use client'

import { Fragment, useEffect, useRef, type ReactNode, type UIEvent } from 'react'
import { Bubble } from '@sharpening/core/components/bubble'
import { Spinner } from '@sharpening/core/components/spinner'
import { cn } from '@sharpening/core/lib/cn'
import { AiChatMessage, type AiChatMessageItem, type AiChatMessageProps } from '@features/ai-chat/ai-chat-message'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'

export type AiChatMessageListProps<Message extends AiChatMessageItem = AiChatMessageItem> = {
    messages: readonly Message[]
    /** Draws a message in place of the plain bubble. */
    renderMessage?: (message: Message) => ReactNode
    isPending: boolean
    isStreaming?: boolean
    labels: { list: string; pending: string; user: string; assistant: string; markdown: AiChatMessageProps['markdownLabels'] }
    empty?: ReactNode
    error?: ReactNode
    className?: string
}

const END_THRESHOLD_PX = 16

/**
 * Scrolling list of a conversation. A new question always moves it to the end. Anything else that grows follows only while the reader is at the end.
 * Pass `isStreaming` while an answer is still arriving, so that screen readers wait for the whole answer.
 */
export const AiChatMessageList = <Message extends AiChatMessageItem>({
    messages,
    renderMessage,
    isPending,
    isStreaming = false,
    labels,
    empty,
    error,
    className,
}: AiChatMessageListProps<Message>) => {
    const scrollerRef = useRef<HTMLDivElement>(null)
    const contentRef = useRef<HTMLDivElement>(null)
    const isAtEndRef = useRef(true)
    const scrollTopRef = useRef(0)

    const lastQuestionId = messages.findLast(({ role }) => role === 'user')?.id
    const isEmpty = messages.length === 0 && !isPending && !error

    const scrollToEnd = () => {
        const scroller = scrollerRef.current
        if (!scroller) return

        scroller.scrollTop = scroller.scrollHeight
        scrollTopRef.current = scroller.scrollTop
        isAtEndRef.current = true
    }

    const handleScroll = ({ currentTarget: { scrollTop, scrollHeight, clientHeight } }: UIEvent<HTMLDivElement>) => {
        const isAtEnd = scrollHeight - scrollTop - clientHeight <= END_THRESHOLD_PX
        const isMovedUp = scrollTop < scrollTopRef.current
        scrollTopRef.current = scrollTop
        if (isAtEnd || isMovedUp) isAtEndRef.current = isAtEnd
    }

    useEffect(() => {
        const scroller = scrollerRef.current
        const content = contentRef.current
        if (!scroller || !content) return

        const observer = new ResizeObserver(() => {
            if (isAtEndRef.current) scrollToEnd()
        })
        observer.observe(scroller)
        observer.observe(content)
        return () => observer.disconnect()
    }, [])

    useEffect(() => {
        scrollToEnd()
    }, [lastQuestionId])

    return (
        <ScrollFrame
            viewportRef={scrollerRef}
            data-slot='ai-chat-message-list'
            role='log'
            aria-label={labels.list}
            aria-busy={isStreaming || undefined}
            tabIndex={0}
            onScroll={handleScroll}
            className={cn('bg-background', className)}
            contentClassName='flex flex-col'>
            <div ref={contentRef} className='flex shrink-0 grow flex-col gap-3 p-3'>
                {isEmpty ? empty : null}
                {messages.map((message) =>
                    renderMessage ? (
                        <Fragment key={message.id}>{renderMessage(message)}</Fragment>
                    ) : (
                        <AiChatMessage
                            key={message.id}
                            message={message}
                            roleLabel={message.role === 'user' ? labels.user : labels.assistant}
                            markdownLabels={labels.markdown}
                        />
                    ),
                )}
                {isPending ? (
                    <Bubble roleVariant='assistant' className='flex w-fit max-w-[min(85%,40rem)] items-center gap-2 text-muted-foreground'>
                        <Spinner aria-hidden='true' className='size-3.5 shrink-0' />
                        <span className='min-w-0'>{labels.pending}</span>
                    </Bubble>
                ) : null}
                {error}
            </div>
        </ScrollFrame>
    )
}
