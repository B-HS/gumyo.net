import type { FC, PropsWithChildren } from 'react'
import { cn } from '@sharpening/core/lib/cn'

export type RefreshRegionProps = PropsWithChildren<{ isRefreshing: boolean; className?: string }>

/**
 * Keeps the earlier result dimmed while the next one loads. Filters and page navigation stay outside.
 */
export const RefreshRegion: FC<RefreshRegionProps> = ({ isRefreshing, className, children }) => (
    <div
        data-slot='refresh-region'
        aria-busy={isRefreshing}
        className={cn('min-w-0 transition-opacity duration-150 ease-standard', isRefreshing && 'opacity-60', className)}>
        {children}
    </div>
)
