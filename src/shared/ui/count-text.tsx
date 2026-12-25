import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { formatCount } from '@shared/ui/format-count'

export type CountTextProps = { value: number; label?: string; unit?: string; className?: string }

export const CountText: FC<CountTextProps> = ({ value, label, unit, className }) => (
    <span data-slot='count-text' className={cn('shrink-0 font-sans text-2xs whitespace-nowrap text-muted-foreground', className)}>
        {label ? <span className='me-px'>{`${label} `}</span> : null}
        <span className={cn('font-mono tabular-nums', value !== 0 && 'text-foreground')}>{formatCount(value)}</span>
        {unit}
    </span>
)
