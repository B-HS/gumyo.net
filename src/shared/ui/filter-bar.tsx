import type { FC, PropsWithChildren } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { BarStrip } from '@shared/ui/bar-strip'

export type FilterBarProps = PropsWithChildren<{ className?: string }>

export const FilterBar: FC<FilterBarProps> = ({ className, children }) => (
    <BarStrip data-slot='filter-bar' className={cn('h-9 shrink-0 border-b border-border bg-card', className)}>
        {children}
    </BarStrip>
)
