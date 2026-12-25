import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { formatCount } from '@shared/ui/format-count'

export type RatioTextProps = { value: number; total: number; label?: string; unit?: string; isSmall?: boolean; className?: string }

export const RatioText: FC<RatioTextProps> = ({ value, total, label, unit, isSmall = false, className }) => (
    <span
        data-slot='ratio-text'
        className={cn('shrink-0 font-sans whitespace-nowrap text-muted-foreground', isSmall ? 'text-3xs' : 'text-2xs', className)}>
        {label ? <span className='me-px'>{`${label} `}</span> : null}
        <span className='font-mono tabular-nums'>
            <span className={cn(value !== 0 && 'text-foreground')}>{formatCount(value)}</span> / {formatCount(total)}
        </span>
        {unit ? <span className='ms-px'>{` ${unit}`}</span> : null}
    </span>
)
