'use client'

import { useTranslations } from 'next-intl'
import { type ReactNode, useRef } from 'react'
import { Skeleton } from '@sharpening/core/components/skeleton'
import { cn } from '@sharpening/core/lib/cn'
import { isMissingAddressError } from '@features/rbms/dashboard/is-missing-address-error'
import { RbmsLoadError } from '@features/rbms/load-error/rbms-load-error'
import { EmptyState } from '@shared/ui/empty-state'
import { LoadingRegion } from '@shared/ui/loading-region'

export type DashboardQuery<Data> = { data: Data | undefined; error: Error | null; refetch: () => Promise<unknown> }

export type DashboardQueryStateProps<Data> = {
    query: DashboardQuery<Data>
    loadingLabel: string
    errorMessage: string
    /** Shown in place of `children` once the data has arrived, such as an `EmptyState`. */
    empty?: ReactNode
    className?: string
    loadingClassName?: string
    children: (data: Data) => ReactNode
}

/**
 * Body of a panel that shows one query: a skeleton, the failure with a retry, `empty`, or the data, which stays on screen when a later read fails.
 * An address that the server does not have yet is named as such, because a retry does not help.
 */
export const DashboardQueryState = <Data,>({
    query: { data, error, refetch },
    loadingLabel,
    errorMessage,
    empty,
    className,
    loadingClassName,
    children,
}: DashboardQueryStateProps<Data>) => {
    const contentRef = useRef<HTMLDivElement>(null)
    const t = useTranslations('pages.dashboard')

    const renderContent = () => {
        if (data !== undefined) return empty || children(data)
        if (isMissingAddressError(error)) return <EmptyState size='inline' title={t('notReady')} className='flex-1' />
        if (error !== null) return <RbmsLoadError title={errorMessage} nextFocusRef={contentRef} onRetry={refetch} />

        return (
            <LoadingRegion label={loadingLabel} className={cn('flex min-h-24 flex-1 flex-col p-3.5', loadingClassName)}>
                <Skeleton className='min-h-0 flex-1' />
            </LoadingRegion>
        )
    }

    return (
        <div ref={contentRef} tabIndex={-1} className={cn('flex min-w-0 flex-1 flex-col outline-none', data !== undefined && !empty && className)}>
            {renderContent()}
        </div>
    )
}
