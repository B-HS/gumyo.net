import type { FC } from 'react'
import type { DashboardGrade } from '@entities/rbms/dashboard/dashboard.schema'
import { toPercent } from '@shared/lib/math'
import { formatCount } from '@shared/ui/format-count'

export type GradeDistributionChartProps = { grades: readonly DashboardGrade[]; label: string }

const MIN_BAR_PERCENT = 2

/** One vertical bar per DJ grade, tall in proportion to the most frequent one. A grade that no chart has keeps its place. */
export const GradeDistributionChart: FC<GradeDistributionChartProps> = ({ grades, label }) => {
    const peak = Math.max(1, ...grades.map(({ count }) => count))

    return (
        <ul data-slot='grade-distribution-chart' aria-label={label} className='grid min-w-0 auto-cols-fr grid-flow-col gap-1'>
            {grades.map(({ grade, count }) => (
                <li key={grade} className='flex min-w-0 flex-col items-stretch gap-0.5 text-center'>
                    <div className='flex h-20 items-end border-b border-border'>
                        <div
                            role='img'
                            aria-label={`${grade} ${formatCount(count)}`}
                            className='w-full bg-muted-foreground/70'
                            style={{ height: count > 0 ? `${Math.max(MIN_BAR_PERCENT, toPercent(count, peak))}%` : 0 }}
                        />
                    </div>
                    <span className='text-xs font-medium'>{grade}</span>
                    <span className='font-mono text-2xs text-muted-foreground tabular-nums'>{formatCount(count)}</span>
                </li>
            ))}
        </ul>
    )
}
