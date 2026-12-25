'use client'

import { useId, type FC, type ReactNode } from 'react'
import { Progress } from '@sharpening/core/components/progress'
import { cn } from '@sharpening/core/lib/cn'
import { clamp } from '@shared/lib/math'
import { PercentText } from '@shared/ui/percent-text'

export type LabeledProgressProps = {
    label: string
    labelText?: ReactNode
    value: number
    max?: number
    valueText?: ReactNode
    layout?: 'stacked' | 'inline'
    tone?: 'default' | 'warning' | 'destructive'
    className?: string
}

const FULL_PERCENT = 100
const TONE_CLASS_NAMES = {
    default: '',
    warning: '*:data-[slot=progress-indicator]:bg-warning',
    destructive: '*:data-[slot=progress-indicator]:bg-destructive',
} as const satisfies Record<NonNullable<LabeledProgressProps['tone']>, string>

export const LabeledProgress: FC<LabeledProgressProps> = ({
    label,
    labelText,
    value,
    max = FULL_PERCENT,
    valueText,
    layout = 'stacked',
    tone = 'default',
    className,
}) => {
    const id = useId()

    const isInline = layout === 'inline'
    const labelTextId = labelText && !isInline ? id : undefined
    const total = Math.max(0, max)
    const current = clamp(value, 0, total)
    const bar = (
        <Progress
            value={current}
            max={total}
            aria-label={label}
            aria-describedby={labelTextId}
            className={cn(isInline && 'w-16 shrink-0 sm:w-24', TONE_CLASS_NAMES[tone])}
        />
    )
    const amount = (
        <span className={cn('shrink-0 font-mono text-2xs leading-4 tabular-nums', isInline && 'min-w-7 text-end')}>
            {valueText ?? <PercentText value={current} total={total} />}
        </span>
    )

    if (isInline)
        return (
            <div data-slot='labeled-progress' className={cn('flex shrink-0 items-center gap-2.5', className)}>
                {bar}
                {amount}
            </div>
        )

    return (
        <div data-slot='labeled-progress' className={cn('flex min-w-0 flex-col gap-1.5', className)}>
            <div className='flex min-w-0 items-baseline justify-between gap-2.5'>
                <span
                    id={labelTextId}
                    aria-hidden={labelTextId ? undefined : true}
                    className='min-w-0 truncate text-2xs leading-4 text-muted-foreground'>
                    {labelTextId ? labelText : label}
                </span>
                {amount}
            </div>
            {bar}
        </div>
    )
}
