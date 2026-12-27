import type { FC } from 'react'
import type { MetricsPoint } from '@entities/gumyo/metrics-log/metrics-log.schema'
import { formatKstDateTime } from '@shared/lib/date'

export type TrendChartProps = {
    /** What the values are, such as the path of a field. */
    name: string
    /** Values from the oldest. At least one. */
    points: readonly MetricsPoint[]
}

const WIDTH = 100
const HEIGHT = 100
const MAX_FRACTION_DIGITS = 2

const formatValue = (value: number) => value.toLocaleString('ko-KR', { maximumFractionDigits: MAX_FRACTION_DIGITS })

/** Line of one value over time. The left end is the oldest report and the right end the newest, and the scale runs from the lowest to the highest value. */
export const TrendChart: FC<TrendChartProps> = ({ name, points }) => {
    const values = points.map(({ value }) => value)
    const times = points.map(({ measuredAt }) => Date.parse(measuredAt))
    const [lowest, highest] = [Math.min(...values), Math.max(...values)]
    const [start, end] = [times[0] ?? 0, times.at(-1) ?? 0]
    const latest = values.at(-1) ?? 0

    const toX = (time: number) => (end === start ? WIDTH : ((time - start) / (end - start)) * WIDTH)
    const toY = (value: number) => (highest === lowest ? HEIGHT / 2 : ((highest - value) / (highest - lowest)) * HEIGHT)
    const line = points.map(({ value }, index) => `${toX(times[index] ?? 0)},${toY(value)}`).join(' ')

    return (
        <div
            role='img'
            aria-label={`${name} 추이. 값 ${points.length}개, 최저 ${formatValue(lowest)}, 최고 ${formatValue(highest)}, 마지막 ${formatValue(latest)}`}
            className='flex h-40 min-w-0 gap-2.5 px-3.5 py-3 font-mono text-2xs leading-4 text-muted-foreground tabular-nums'>
            <div className='mb-6 flex shrink-0 flex-col justify-between text-end'>
                <span className='-mt-2'>{formatValue(highest)}</span>
                <span className='-mb-2'>{formatValue(lowest)}</span>
            </div>
            <div className='flex min-w-0 flex-1 flex-col gap-2'>
                <svg
                    aria-hidden='true'
                    viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
                    preserveAspectRatio='none'
                    className='min-h-0 w-full flex-1 overflow-visible border-y border-border'>
                    <polyline
                        points={points.length === 1 ? `0,${toY(latest)} ${line}` : line}
                        fill='none'
                        vectorEffect='non-scaling-stroke'
                        className='stroke-foreground stroke-[1.5]'
                    />
                </svg>
                <div className='flex shrink-0 justify-between gap-3'>
                    <span>{formatKstDateTime(points[0]?.measuredAt ?? '')}</span>
                    <span>{formatKstDateTime(points.at(-1)?.measuredAt ?? '')}</span>
                </div>
            </div>
        </div>
    )
}
