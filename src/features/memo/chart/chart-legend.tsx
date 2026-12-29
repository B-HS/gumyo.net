import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import type { DrawnSeries } from '@features/memo/chart/chart-drawing.type'

type ChartLegendProps = { label: string; series: readonly DrawnSeries[]; isLine: boolean }

/** Says which color stands for what. */
export const ChartLegend: FC<ChartLegendProps> = ({ label, series, isLine }) => (
    <ul aria-label={label} className='flex flex-wrap gap-x-4 gap-y-1.5'>
        {series.map(({ id, name, toneClass }) => (
            <li key={id} className='flex max-w-48 items-center gap-1.5 text-2xs leading-normal'>
                <span aria-hidden='true' className={cn('shrink-0 bg-current', isLine ? 'h-0.5 w-3' : 'size-2', toneClass)} />
                <span className='truncate'>{name}</span>
            </li>
        ))}
    </ul>
)
