import type { FC } from 'react'
import { toPercent } from '@shared/lib/math'

export type PlayDayChartProps = {
    days: readonly { date: string; playMs: number; label: string }[]
    listLabel: string
}

const MIN_BAR_PERCENT = 2

/**
 * One bar per day, tall in proportion to the busiest day. A day without play keeps its empty column.
 * `label` of a day is its name for assistive technology and its hover title.
 */
export const PlayDayChart: FC<PlayDayChartProps> = ({ days, listLabel }) => {
    const peakMs = Math.max(1, ...days.map(({ playMs }) => playMs))

    return (
        <div data-slot='play-day-chart' className='flex min-w-0 flex-col gap-1'>
            <ul aria-label={listLabel} className='flex h-28 items-end gap-px border-b border-border'>
                {days.map(({ date, playMs, label }) => (
                    <li key={date} className='flex h-full min-w-0 flex-1 items-end'>
                        <div
                            role='img'
                            aria-label={label}
                            title={label}
                            className='w-full bg-primary'
                            style={{ height: playMs > 0 ? `${Math.max(MIN_BAR_PERCENT, toPercent(playMs, peakMs))}%` : 0 }}
                        />
                    </li>
                ))}
            </ul>
            <div className='flex justify-between font-mono text-2xs text-muted-foreground tabular-nums'>
                <span>{days[0]?.date}</span>
                <span>{days.at(-1)?.date}</span>
            </div>
        </div>
    )
}
