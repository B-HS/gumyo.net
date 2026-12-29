import type { FC, ReactNode } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import type { DrawnGroup, DrawnSeries } from '@features/memo/chart/chart-drawing.type'
import { ChartTip } from '@features/memo/chart/chart-tip'
import { describeGroup } from '@features/memo/chart/describe-group'

type ChartSlotProps = {
    drawn: DrawnGroup
    series: readonly DrawnSeries[]
    index: number
    /** Only one of so many places has its name below. */
    every: number
    heightClass: string
    onOpen: (id: string) => void
    children: ReactNode
}

/** The place of a group on a chart. All of it can be pressed, because a small bar is hard to hit. */
export const ChartSlot: FC<ChartSlotProps> = ({ drawn, series, index, every, heightClass, onOpen, children }) => (
    <li className='relative flex min-w-0 flex-1'>
        <ChartTip drawn={drawn} series={series}>
            <button
                type='button'
                aria-label={describeGroup(drawn, series)}
                onClick={() => onOpen(drawn.group.id)}
                className='group flex min-w-0 flex-1 flex-col transition-colors outline-none hover:bg-muted/60 focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset'>
                <span className={cn('relative block w-full shrink-0', heightClass)}>{children}</span>
                <span className='relative block h-6 w-full text-2xs leading-6 text-muted-foreground'>
                    {index % every === 0 ? (
                        <span
                            className={cn('absolute start-0 top-0 truncate px-0.5', every === 1 ? 'text-center' : 'text-start')}
                            style={{ width: `${every * 100}%` }}>
                            {drawn.name}
                        </span>
                    ) : null}
                </span>
            </button>
        </ChartTip>
    </li>
)
