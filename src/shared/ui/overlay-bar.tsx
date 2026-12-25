import type { FC, ReactNode } from 'react'
import { cn } from '@sharpening/core/lib/cn'

export type OverlayBarProps = {
    title: ReactNode
    end?: ReactNode
    variant?: 'panel' | 'sidebar'
    className?: string
}

const VARIANT_CLASS = {
    panel: 'border-border bg-card',
    sidebar: 'border-sidebar-border bg-sidebar',
} as const

export const OverlayBar: FC<OverlayBarProps> = ({ title, end, variant = 'panel', className }) => (
    <div data-slot='overlay-bar' className={cn('flex h-sub-bar shrink-0 items-stretch justify-between border-b', VARIANT_CLASS[variant], className)}>
        <div className='flex min-w-0 flex-1 items-center gap-2.5 px-3.5'>
            <div className='max-w-full shrink-0 truncate text-xs leading-normal font-semibold text-foreground'>{title}</div>
        </div>
        {end}
    </div>
)
