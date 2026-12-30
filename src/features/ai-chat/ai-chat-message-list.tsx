'use client'

import { ArrowDown } from 'lucide-react'
import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react'
import { Bubble } from '@sharpening/core/components/bubble'
import { Button } from '@sharpening/core/components/button'
import { Spinner } from '@sharpening/core/components/spinner'
import { cn } from '@sharpening/core/lib/cn'
import { AiChatAnswerActions, type AiChatAnswerActionsProps } from '@features/ai-chat/ai-chat-answer-actions'
import { AiChatMessage, type AiChatMessageItem, type AiChatMessageProps } from '@features/ai-chat/ai-chat-message'
import { REDUCED_MOTION_MEDIA_QUERY } from '@shared/constants/media-query'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'

export type AiChatMessageListProps<Message extends AiChatMessageItem = AiChatMessageItem> = {
    messages: readonly Message[]
    /** Draws a message in place of the plain bubble. */
    renderMessage?: (message: Message) => ReactNode
    renderAnswer?: AiChatMessageProps['renderAnswer']
    isPending: boolean
    isStreaming?: boolean
    labels: {
        list: string
        pending: string
        user: string
        assistant: string
        markdown: AiChatMessageProps['markdownLabels']
        /** Shows a button that returns to the end while the reader is away from it. */
        scrollToEnd?: string
        /** Shows the buttons below every finished answer. */
        answerActions?: AiChatAnswerActionsProps['labels']
    }
    /** Asks the last question again. Its button is only below the last answer. */
    onRegenerate?: () => void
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
    renderAnswer,
    isPending,
    isStreaming = false,
    labels,
    onRegenerate,
    empty,
    error,
    className,
}: AiChatMessageListProps<Message>) => {
    const scrollerRef = useRef<HTMLDivElement>(null)
    const contentRef = useRef<HTMLDivElement>(null)
    const isFollowingRef = useRef(true)
    const scrollTopRef = useRef(0)

    const [isAtEnd, setIsAtEnd] = useState(true)

    const lastQuestionId = messages.findLast(({ role }) => role === 'user')?.id
    const isEmpty = messages.length === 0 && !isPending && !error

    const jumpToEnd = () => {
        const scroller = scrollerRef.current
        if (!scroller) return

        scroller.scrollTop = scroller.scrollHeight
        scrollTopRef.current = scroller.scrollTop
        isFollowingRef.current = true
        setIsAtEnd(true)
    }

    const updatePosition = () => {
        const scroller = scrollerRef.current
        if (!scroller) return

        const { scrollTop, scrollHeight, clientHeight } = scroller
        const isEndReached = scrollHeight - scrollTop - clientHeight <= END_THRESHOLD_PX
        const isMovedUp = scrollTop < scrollTopRef.current
        scrollTopRef.current = scrollTop
        if (isEndReached || isMovedUp) isFollowingRef.current = isEndReached
        setIsAtEnd(isEndReached)
    }

    const handleScrollToEnd = () => {
        const scroller = scrollerRef.current
        if (!scroller) return

        isFollowingRef.current = true
        scroller.scrollTo({ top: scroller.scrollHeight, behavior: window.matchMedia(REDUCED_MOTION_MEDIA_QUERY).matches ? 'auto' : 'smooth' })
    }

    const renderDefaultMessage = (message: Message, index: number) => {
        const isLast = index === messages.length - 1
        const hasActions = labels.answerActions !== undefined && message.role === 'assistant' && !(isLast && isStreaming)

        return (
            <Fragment key={message.id}>
                <AiChatMessage
                    message={message}
                    roleLabel={message.role === 'user' ? labels.user : labels.assistant}
                    markdownLabels={labels.markdown}
                    renderAnswer={renderAnswer}
                />
                {hasActions && labels.answerActions ? (
                    <AiChatAnswerActions
                        content={message.content}
                        labels={labels.answerActions}
                        onRegenerate={isLast && !isPending ? onRegenerate : undefined}
                    />
                ) : null}
            </Fragment>
        )
    }

    useEffect(() => {
        const scroller = scrollerRef.current
        const content = contentRef.current
        if (!scroller || !content) return

        const observer = new ResizeObserver(() => {
            if (isFollowingRef.current) jumpToEnd()
            else updatePosition()
        })
        observer.observe(scroller)
        observer.observe(content)
        return () => observer.disconnect()
    }, [])

    useEffect(() => {
        jumpToEnd()
    }, [lastQuestionId])

    return (
        <div className={cn('relative flex min-h-0 flex-col bg-background', className)}>
            <ScrollFrame
                viewportRef={scrollerRef}
                data-slot='ai-chat-message-list'
                role='log'
                aria-label={labels.list}
                aria-busy={isStreaming || undefined}
                tabIndex={0}
                onScroll={updatePosition}
                className='flex-auto'
                contentClassName='flex flex-col'>
                <div ref={contentRef} className='flex shrink-0 grow flex-col gap-3 p-3'>
                    {isEmpty ? empty : null}
                    {messages.map((message, index) =>
                        renderMessage ? <Fragment key={message.id}>{renderMessage(message)}</Fragment> : renderDefaultMessage(message, index),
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
            {labels.scrollToEnd ? (
                <Button
                    type='button'
                    variant='outline'
                    size='icon-sm'
                    aria-label={labels.scrollToEnd}
                    title={labels.scrollToEnd}
                    inert={isAtEnd}
                    onClick={handleScrollToEnd}
                    className={cn(
                        'absolute inset-e-3 bottom-3 bg-popover text-foreground shadow-md transition-opacity duration-150 ease-standard hover:bg-muted',
                        isAtEnd && 'pointer-events-none opacity-0',
                    )}>
                    <ArrowDown aria-hidden='true' />
                </Button>
            ) : null}
        </div>
    )
}
