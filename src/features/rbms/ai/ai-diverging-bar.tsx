import type { FC, PropsWithChildren } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { clamp } from '@shared/lib/math'

export type AiDivergingBarProps = PropsWithChildren<{
    value: number
    /** The value at which the bar reaches the end of its half. */
    fullScale: number
    negativeClassName?: string
    positiveClassName?: string
    className?: string
}>

const HALF_PERCENT = 50

/** Bar from the middle, to the left for a loss and to the right for a gain. It has no name, so write the value next to it. */
export const AiDivergingBar: FC<AiDivergingBarProps> = ({
    value,
    fullScale,
    negativeClassName = 'bg-destructive/70',
    positiveClassName = 'bg-primary/70',
    className,
    children,
}) => {
    const width = `${clamp(Math.abs(value) / fullScale, 0, 1) * HALF_PERCENT}%`

    return (
        <span data-slot='ai-diverging-bar' aria-hidden='true' className={cn('relative block h-2 min-w-0 bg-muted', className)}>
            <span className='absolute inset-y-0 left-1/2 w-px bg-border' />
            {children}
            <span
                className={cn('absolute inset-y-0', value < 0 ? ['right-1/2', negativeClassName] : ['left-1/2', positiveClassName])}
                style={{ width }}
            />
        </span>
    )
}
