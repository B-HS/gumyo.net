import type { FC, ReactElement } from 'react'
import { Tooltip, TooltipContent, TooltipTrigger } from '@sharpening/core/components/tooltip'
import { cn } from '@sharpening/core/lib/cn'
import type { DrawnGroup, DrawnSeries } from '@features/memo/chart/chart-drawing.type'

type ChartTipProps = { drawn: DrawnGroup; series: readonly DrawnSeries[]; side?: 'top' | 'right'; children: ReactElement }

/** Says what a place on a chart comes to while the pointer or the keyboard is there. */
export const ChartTip: FC<ChartTipProps> = ({ drawn: { name, text, texts, group }, series, side = 'top', children }) => (
    <Tooltip>
        <TooltipTrigger asChild>{children}</TooltipTrigger>
        <TooltipContent side={side} className='max-w-64 flex-col items-stretch gap-1.5 leading-normal'>
            <span className='flex items-baseline justify-between gap-4'>
                <span className='truncate text-muted-foreground'>{name}</span>
                <span className='font-semibold tabular-nums'>{text}</span>
            </span>
            {series.length < 2
                ? null
                : series.map(({ id, name: seriesName, toneClass }, index) =>
                      group.parts[index]?.value === null ? null : (
                          <span key={id} className='flex items-center gap-2'>
                              <span aria-hidden='true' className={cn('h-0.5 w-3 shrink-0 bg-current', toneClass)} />
                              <span className='min-w-0 flex-1 truncate text-muted-foreground'>{seriesName}</span>
                              <span className='font-semibold tabular-nums'>{texts[index]}</span>
                          </span>
                      ),
                  )}
        </TooltipContent>
    </Tooltip>
)
