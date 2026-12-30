import type { FC, ReactNode } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { placeOnScale } from '@entities/memo/database/chart-scale'
import type { ChartDrawing } from '@features/memo/chart/chart-drawing.type'
import { PLOT_HEIGHT_CLASS } from '@features/memo/chart/chart-size.constant'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'

type ChartFrameProps = { drawing: ChartDrawing; minWidth: string; children: ReactNode }

const toPercent = (part: number) => `${part * 100}%`

/** The axis on the side with its numbers, and the lines behind the bars or the points. What does not fit scrolls below the axis. */
export const ChartFrame: FC<ChartFrameProps> = ({ drawing: { chart, scale, lines, writeTick }, minWidth, children }) => {
    const heightClass = PLOT_HEIGHT_CLASS[chart.height]
    const ticks = scale.ticks.map((tick) => ({ tick, text: writeTick(tick), bottom: toPercent(placeOnScale(tick, scale)) }))
    const widest = ticks.reduce((longest, { text }) => (text.length > longest.length ? text : longest), '')

    return (
        <div className='flex min-w-0 flex-col gap-1.5'>
            {chart.valueLabel === '' ? null : <p className='truncate text-2xs leading-normal text-muted-foreground'>{chart.valueLabel}</p>}
            <ScrollFrame orientation='horizontal' contentClassName='pt-5'>
                <div className='relative flex w-max min-w-full'>
                    <div
                        aria-hidden='true'
                        className={cn(
                            'sticky start-0 z-10 shrink-0 bg-background font-mono text-2xs leading-none text-muted-foreground tabular-nums',
                            heightClass,
                        )}>
                        <span className='relative block h-full pe-2'>
                            <span className='invisible'>{widest}</span>
                            {ticks.map(({ tick, text, bottom }) => (
                                <span key={tick} className='absolute end-2 translate-y-1/2 whitespace-nowrap' style={{ bottom }}>
                                    {text}
                                </span>
                            ))}
                        </span>
                    </div>
                    <div className='relative flex-1' style={{ minWidth }}>
                        <div aria-hidden='true' className={cn('pointer-events-none absolute inset-x-0 top-0', heightClass)}>
                            {ticks.map(({ tick, bottom }) =>
                                chart.hasGrid || tick === 0 ? (
                                    <span
                                        key={tick}
                                        className={cn('absolute inset-x-0 border-t', tick === 0 ? 'border-muted-foreground/60' : 'border-border')}
                                        style={{ bottom }}
                                    />
                                ) : null,
                            )}
                        </div>
                        {children}
                        <div aria-hidden='true' className={cn('pointer-events-none absolute inset-x-0 top-0', heightClass)}>
                            {lines.map(({ value, toneClass }, index) => (
                                <span
                                    key={index}
                                    className={cn('absolute inset-x-0 border-t border-dashed border-current', toneClass)}
                                    style={{ bottom: toPercent(placeOnScale(value, scale)) }}
                                />
                            ))}
                        </div>
                    </div>
                    {lines.length === 0 ? null : (
                        <ul className={cn('relative w-24 shrink-0 text-2xs leading-tight tabular-nums', heightClass)}>
                            {lines.map(({ value, text }, index) => (
                                <li
                                    key={index}
                                    className='absolute inset-x-0 line-clamp-2 translate-y-1/2 ps-2'
                                    style={{ bottom: toPercent(placeOnScale(value, scale)) }}>
                                    {text}
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            </ScrollFrame>
            {chart.groupLabel === '' ? null : (
                <p className='truncate text-center text-2xs leading-normal text-muted-foreground'>{chart.groupLabel}</p>
            )}
        </div>
    )
}
