import type { FC, PropsWithChildren } from 'react'
import { cn } from '@sharpening/core/lib/cn'

export type LoadingRegionProps = PropsWithChildren<{ label: string; className?: string }>

/**
 * Names the skeleton of a first load. Hide a `Spinner` placed inside, because it is a status of its own.
 */
export const LoadingRegion: FC<LoadingRegionProps> = ({ label, className, children }) => (
    <div data-slot='loading-region' role='status' aria-label={label} aria-busy='true' className={cn('min-w-0', className)}>
        {children}
    </div>
)
