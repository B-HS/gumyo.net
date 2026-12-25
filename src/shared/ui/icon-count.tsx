import type { FC, ReactNode } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { formatCount } from '@shared/ui/format-count'

export type IconCountProps = { icon: ReactNode; label: string; value: number; hasValueSlot?: boolean; className?: string }

export const IconCount: FC<IconCountProps> = ({ icon, label, value, hasValueSlot = false, className }) => (
    <span
        data-slot='icon-count'
        className={cn(
            'flex shrink-0 items-center gap-1 font-mono text-2xs tabular-nums',
            value === 0 ? 'text-muted-foreground' : 'text-foreground',
            className,
        )}>
        <span aria-hidden='true' className='shrink-0 text-muted-foreground [&_svg]:block [&_svg]:size-3'>
            {icon}
        </span>
        <span className='sr-only'>{label}</span>
        <span className={cn('shrink-0 self-baseline', hasValueSlot && 'min-w-5 text-end')}>{formatCount(value)}</span>
    </span>
)
