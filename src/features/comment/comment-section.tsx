import { type FC, type PropsWithChildren, type ReactNode, useId } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { ListSkeleton } from '@shared/ui/list-skeleton'
import { RefreshRegion } from '@shared/ui/refresh-region'
import { RowList } from '@shared/ui/row-list'
import { SectionBar } from '@shared/ui/section-bar'

export type CommentSectionProps = PropsWithChildren<{
    id?: string
    title: string
    eyebrow?: string
    count?: number
    countUnit?: string
    form?: ReactNode
    state: 'ready' | 'loading' | 'error' | 'empty'
    loadingLabel: string
    error?: ReactNode
    empty?: ReactNode
    isRefreshing?: boolean
    footer?: ReactNode
    className?: string
}>

const SKELETON_COUNT = 3

/**
 * Comments of one post: bar, form, then the list named by the title. Keep `ready` while a refetch fails so that loaded comments stay on screen.
 */
export const CommentSection: FC<CommentSectionProps> = ({
    id,
    title,
    eyebrow,
    count,
    countUnit,
    form,
    state,
    loadingLabel,
    error,
    empty,
    isRefreshing = false,
    footer,
    className,
    children,
}) => {
    const titleId = useId()

    const content = {
        ready: (
            <RowList labelledBy={titleId} hasClosingLine={false}>
                {children}
            </RowList>
        ),
        loading: <ListSkeleton label={loadingLabel} count={SKELETON_COUNT} variant='comment' hasClosingLine={false} />,
        error,
        empty,
    } as const satisfies Record<CommentSectionProps['state'], ReactNode>

    return (
        <section id={id} data-slot='comment-section' aria-labelledby={titleId} className={cn('flex min-w-0 flex-col bg-card', className)}>
            <SectionBar eyebrow={eyebrow} title={title} titleId={titleId} count={count} countUnit={countUnit} />
            {form ? (
                <div data-slot='comment-composer' className='min-w-0 border-b border-border'>
                    {form}
                </div>
            ) : null}
            <RefreshRegion isRefreshing={isRefreshing} className='flex flex-1 flex-col'>
                {content[state]}
            </RefreshRegion>
            {footer}
        </section>
    )
}
