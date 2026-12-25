'use client'

import type { FC, MouseEvent, ReactNode } from 'react'
import { ArrowDown, TriangleAlert } from 'lucide-react'
import { cn } from '@sharpening/core/lib/cn'
import { useLoadMoreSentinel } from '@shared/hooks/use-load-more-sentinel'
import { isPlainLeftClick } from '@shared/lib/is-plain-left-click'
import { ActionAlert } from '@shared/ui/action-alert'
import { BarButton } from '@shared/ui/bar-button'
import { RetryButton } from '@shared/ui/retry-button'
import { useFocusHandoff } from '@shared/ui/use-focus-handoff'

export type InfiniteListEndProps = {
    status: 'idle' | 'loading' | 'error'
    hasMore: boolean
    labels: { more: string; loading: string; loadingName: string; end: string; errorTitle: string; errorDescription: string; retry: string }
    leading?: ReactNode
    end?: ReactNode
    nextHref?: string
    isAutoLoaded?: boolean
    onLoadMore: () => void | Promise<void>
}

const CELL_TEXT_CLASS_NAME = 'flex min-w-0 items-center gap-1.5 px-3.5 text-2xs text-muted-foreground'
const NEXT_FOCUS_SELECTOR = '[data-slot=infinite-list-more], [data-slot=infinite-list-closing], [data-slot=retry-button]'

/**
 * End of a list that loads more. The button stays while it loads, so the keyboard focus stays on it.
 * When the button gives way to the error or to the closing text, or the retry button to it, the focus moves there.
 */
export const InfiniteListEnd: FC<InfiniteListEndProps> = ({ status, hasMore, labels, leading, end, nextHref, isAutoLoaded = false, onLoadMore }) => {
    const isError = status === 'error'
    const isLoading = status === 'loading'

    const sentinelRef = useLoadMoreSentinel({ isEnabled: isAutoLoaded && hasMore && status === 'idle', onLoadMore })
    const handoffRef = useFocusHandoff(() => () => sentinelRef.current?.querySelector<HTMLElement>(NEXT_FOCUS_SELECTOR))

    const handleMoreClick = (event: MouseEvent<HTMLAnchorElement & HTMLButtonElement>) => {
        if (event.defaultPrevented || !isPlainLeftClick(event)) return

        event.preventDefault()
        void onLoadMore()
    }

    const failure = (
        <div key='failure' ref={handoffRef}>
            <ActionAlert
                variant='destructive'
                icon={<TriangleAlert />}
                title={labels.errorTitle}
                description={labels.errorDescription}
                actions={<RetryButton label={labels.retry} onRetry={onLoadMore} />}
                className='items-start'
            />
        </div>
    )
    const progress = (
        <>
            <div className='me-auto flex min-w-0 items-center px-3.5'>{leading}</div>
            <p role='status' className={cn(CELL_TEXT_CLASS_NAME, 'empty:p-0')}>
                {isLoading ? (
                    <>
                        <span aria-hidden='true' className='truncate'>
                            {labels.loading}
                        </span>
                        <span className='sr-only'>{labels.loadingName}</span>
                    </>
                ) : null}
            </p>
            {isLoading || hasMore ? (
                <BarButton
                    ref={handoffRef}
                    data-slot='infinite-list-more'
                    isCollapsible
                    isBusy={isLoading}
                    label={labels.more}
                    icon={<ArrowDown />}
                    href={nextHref}
                    linkComponent='a'
                    className='sm:*:px-1'
                    onClick={handleMoreClick}
                />
            ) : (
                <p data-slot='infinite-list-closing' tabIndex={-1} className={cn(CELL_TEXT_CLASS_NAME, 'focus-visible:-outline-offset-1')}>
                    <span className='truncate'>{labels.end}</span>
                    {end ? <span className='flex shrink-0 items-center gap-1.5'>{end}</span> : null}
                </p>
            )}
        </>
    )

    return (
        <div
            ref={sentinelRef}
            data-slot='infinite-list-end'
            aria-busy={isLoading || undefined}
            className={cn('relative shrink-0 border-b border-border bg-card', isError ? 'p-3.5' : 'flex h-9 items-stretch')}>
            {isError ? failure : progress}
        </div>
    )
}
