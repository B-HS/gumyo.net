'use client'

import { useVirtualizer } from '@tanstack/react-virtual'
import { type ComponentProps, type FC, type ReactNode, type RefObject, useEffect } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import type { MailboxMessage } from '@entities/mailbox/mailbox.schema'
import { MessageRowSkeleton } from '@features/mail/message-row/message-row-skeleton'
import { MailLoadError } from '@shared/mail/ui/mail-load-error'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'

const ROW_ESTIMATED_HEIGHT_PX = 77
const ROW_OVERSCAN = 8
const NEXT_PAGE_SKELETON_COUNT = 3

export type MessageVirtualListProps = Omit<ComponentProps<'div'>, 'ref' | 'children'> & {
    scrollRef: RefObject<HTMLDivElement | null>
    messages: MailboxMessage[]
    renderRow: (message: MailboxMessage, options: { isLastRow: boolean }) => ReactNode
    hasNextPage: boolean
    isFetchingNextPage: boolean
    isFetchNextPageError: boolean
    onNextPage: () => void
    /** Stands above the rows and scrolls with them. */
    header?: ReactNode
}

/** Scrolls through messages and draws only the rows in sight. The next page is asked for once the last row comes near. */
export const MessageVirtualList: FC<MessageVirtualListProps> = ({
    scrollRef,
    messages,
    renderRow,
    hasNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
    onNextPage,
    header,
    className,
    ...scrollProps
}) => {
    const virtualizer = useVirtualizer({
        count: messages.length,
        getScrollElement: () => scrollRef.current,
        estimateSize: () => ROW_ESTIMATED_HEIGHT_PX,
        overscan: ROW_OVERSCAN,
        getItemKey: (index) => messages[index]?.id ?? index,
    })
    const virtualItems = virtualizer.getVirtualItems()
    const lastVirtualIndex = virtualItems.at(-1)?.index

    useEffect(() => {
        if (lastVirtualIndex === undefined || lastVirtualIndex < messages.length - 1) return
        if (hasNextPage && !isFetchingNextPage && !isFetchNextPageError) onNextPage()
    }, [lastVirtualIndex, messages.length, hasNextPage, isFetchingNextPage, isFetchNextPageError, onNextPage])

    return (
        <ScrollFrame {...scrollProps} viewportRef={scrollRef} className='flex-1' viewportClassName={cn('overscroll-y-contain', className)}>
            {header}
            <div className='relative w-full' style={{ height: virtualizer.getTotalSize() }}>
                {virtualItems.map(({ key, index, start }) => {
                    const message = messages[index]
                    if (!message) return null
                    return (
                        <div
                            key={key}
                            ref={virtualizer.measureElement}
                            data-index={index}
                            className='absolute inset-s-0 top-0 w-full'
                            style={{ transform: `translateY(${start}px)` }}>
                            {renderRow(message, { isLastRow: index === messages.length - 1 && !hasNextPage })}
                        </div>
                    )
                })}
            </div>
            {isFetchingNextPage && !isFetchNextPageError ? <MessageRowSkeleton count={NEXT_PAGE_SKELETON_COUNT} /> : null}
            {isFetchNextPageError ? <MailLoadError onRetry={() => onNextPage()} isRetrying={isFetchingNextPage} /> : null}
        </ScrollFrame>
    )
}
