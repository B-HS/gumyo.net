import type { FC } from 'react'
import { toPercent } from '@shared/lib/math'
import { AnimatedProgress } from '@shared/trip/ui/animated-progress'
import { PercentText } from '@shared/ui/percent-text'

export type CompletionProgressProps = {
    label: string
    text: string
    completedCount: number
    totalCount: number
}

export const CompletionProgress: FC<CompletionProgressProps> = ({ label, text, completedCount, totalCount }) => (
    <div className='flex min-w-0 flex-col gap-1.5'>
        <div className='flex items-baseline justify-between gap-2.5'>
            <span aria-live='polite' className='min-w-0 truncate text-2xs leading-4 text-muted-foreground tabular-nums'>
                {text}
            </span>
            <PercentText value={completedCount} total={totalCount} />
        </div>
        <AnimatedProgress value={toPercent(completedCount, totalCount)} label={label} />
    </div>
)
