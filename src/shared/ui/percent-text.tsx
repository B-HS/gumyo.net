import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { toPercent } from '@shared/lib/math'

export type PercentTextProps = { value: number; total?: number; className?: string }

export const PercentText: FC<PercentTextProps> = ({ value, total, className }) => {
    const percent = Math.round(total === undefined ? value : toPercent(value, total))

    return (
        <span
            data-slot='percent-text'
            className={cn('shrink-0 font-mono text-2xs tabular-nums', percent === 0 ? 'text-muted-foreground' : 'text-foreground', className)}>
            {percent}%
        </span>
    )
}
