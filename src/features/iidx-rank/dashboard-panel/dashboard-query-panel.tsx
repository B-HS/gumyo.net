'use client'

import { useTranslations } from 'next-intl'
import { type ReactNode, useRef } from 'react'
import { Skeleton } from '@sharpening/core/components/skeleton'
import { cn } from '@sharpening/core/lib/cn'
import { DashboardPanel, type DashboardPanelProps } from '@features/iidx-rank/dashboard-panel/dashboard-panel'
import { LoadError } from '@shared/ui/load-error'
import { LoadingRegion } from '@shared/ui/loading-region'

export type DashboardQueryPanelProps<Data> = Omit<DashboardPanelProps, 'children'> & {
    data: Data | undefined
    isError: boolean
    isRetrying: boolean
    onRetry: () => void | Promise<unknown>
    errorMessage: string
    loadingLabel: string
    /** Shown in place of `children` once the data has arrived, such as an inline `EmptyState`. */
    empty?: ReactNode
    children: (data: Data) => ReactNode
}

/** Home cell of one query. Data that has arrived stays on screen when a refetch fails. */
export const DashboardQueryPanel = <Data,>({
    data,
    isError,
    isRetrying,
    onRetry,
    errorMessage,
    loadingLabel,
    empty,
    contentClassName,
    children,
    ...panelProps
}: DashboardQueryPanelProps<Data>) => {
    const contentRef = useRef<HTMLDivElement>(null)
    const t = useTranslations('common')

    const renderContent = () => {
        if (data !== undefined) return empty || children(data)
        if (isError)
            return (
                <LoadError
                    title={errorMessage}
                    description={t('retryLater')}
                    retryLabel={t('retry')}
                    isRetrying={isRetrying}
                    nextFocusRef={contentRef}
                    onRetry={onRetry}
                />
            )

        return (
            <LoadingRegion label={loadingLabel} className='flex min-h-24 flex-1 flex-col p-3.5'>
                <Skeleton className='min-h-0 flex-1' />
            </LoadingRegion>
        )
    }

    return (
        <DashboardPanel {...panelProps} contentClassName='p-0'>
            <div
                ref={contentRef}
                tabIndex={-1}
                className={cn('flex min-h-0 min-w-0 flex-1 flex-col outline-none', data !== undefined && !empty && cn('p-3.5', contentClassName))}>
                {renderContent()}
            </div>
        </DashboardPanel>
    )
}
