import type { FC, PropsWithChildren } from 'react'
import { cn } from '@sharpening/core/lib/cn'

export type StatusBarProps = PropsWithChildren<{ className?: string }>

export const StatusBar: FC<StatusBarProps> = ({ className, children }) => (
    <div
        data-slot='status-bar'
        className={cn(
            'flex h-7 min-w-0 shrink-0 items-center gap-3 overflow-hidden border-t border-border bg-background px-3 text-2xs whitespace-nowrap',
            className,
        )}>
        {children}
    </div>
)
