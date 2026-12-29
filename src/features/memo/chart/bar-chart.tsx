import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { placeOnScale } from '@entities/memo/database/chart-scale'
import type { ChartProps, DrawnGroup } from '@features/memo/chart/chart-drawing.type'
import { ChartTip } from '@features/memo/chart/chart-tip'
import { describeGroup } from '@features/memo/chart/describe-group'
import { placeMark } from '@features/memo/chart/mark-place'

const ROW_HEIGHT_CLASS = { small: 'min-h-6', medium: 'min-h-8', large: 'min-h-11' } as const
const NAME_CLASS = 'w-24 shrink-0 md:w-36'
const TEXT_CLASS = 'w-20 shrink-0'

/** Bars that lie below each other, with room for long names. */
export const BarChart: FC<ChartProps> = ({ drawing, onGroupOpen }) => {
    const { chart, groups, series, scale, lines, label, writeTick } = drawing
    const isSideBySide = chart.stack === 'side_by_side' && series.length > 1

    const renderMark = ({ spans, toneClass }: DrawnGroup, index: number) => {
        const span = spans[index]
        if (span === undefined) return null
        const { start, isDrawn, length } = placeMark(span, scale)
        if (!isDrawn) return null
        return (
            <span
                key={index}
                className={isSideBySide ? 'relative block h-1.5' : 'absolute inset-y-0'}
                style={{ insetInlineStart: start, width: length }}>
                <span
                    data-slot='chart-mark'
                    className={cn(
                        'absolute inset-y-0 end-0 min-w-px bg-current group-hover:opacity-85',
                        !isSideBySide && span.from !== 0 ? 'start-0.5' : 'start-0',
                        series[index]?.toneClass ?? toneClass,
                    )}
                />
            </span>
        )
    }

    return (
        <div className='flex min-w-0 flex-col gap-1.5'>
            {chart.groupLabel === '' ? null : <p className='truncate text-2xs leading-normal text-muted-foreground'>{chart.groupLabel}</p>}
            <div className={cn('relative', lines.length > 0 && 'pt-5')}>
                <div aria-hidden='true' className='pointer-events-none absolute inset-0 flex gap-3'>
                    <span className={NAME_CLASS} />
                    <span className='relative min-w-0 flex-1'>
                        {scale.ticks.map((tick) =>
                            chart.hasGrid || tick === 0 ? (
                                <span
                                    key={tick}
                                    className={cn('absolute inset-y-0 border-s', tick === 0 ? 'border-muted-foreground/60' : 'border-border')}
                                    style={{ insetInlineStart: `${placeOnScale(tick, scale) * 100}%` }}
                                />
                            ) : null,
                        )}
                    </span>
                    <span className={TEXT_CLASS} />
                </div>
                <ol aria-label={label} className='relative flex flex-col'>
                    {groups.map((drawn) => (
                        <li key={drawn.group.id} className='flex'>
                            <ChartTip drawn={drawn} series={series}>
                                <button
                                    type='button'
                                    aria-label={describeGroup(drawn, series)}
                                    onClick={() => onGroupOpen(drawn.group.id)}
                                    className={cn(
                                        'group flex min-w-0 flex-1 items-center gap-3 py-1 text-2xs leading-normal transition-colors outline-none hover:bg-muted/60 focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset',
                                        ROW_HEIGHT_CLASS[chart.height],
                                    )}>
                                    <span className={cn('truncate text-end text-muted-foreground', NAME_CLASS)}>{drawn.name}</span>
                                    <span className={cn('relative min-w-0 flex-1', isSideBySide ? 'flex flex-col gap-0.5' : 'h-4')}>
                                        {drawn.spans.map((_, index) => renderMark(drawn, index))}
                                    </span>
                                    <span className={cn('truncate text-start font-mono font-medium tabular-nums', TEXT_CLASS)}>{drawn.text}</span>
                                </button>
                            </ChartTip>
                        </li>
                    ))}
                </ol>
                <div className='pointer-events-none absolute inset-0 flex gap-3'>
                    <span className={NAME_CLASS} />
                    <span className='relative min-w-0 flex-1'>
                        {lines.map(({ value, text, toneClass }, index) => (
                            <span
                                key={index}
                                className={cn('absolute inset-y-0 border-s border-dashed border-current', toneClass)}
                                style={{ insetInlineStart: `${placeOnScale(value, scale) * 100}%` }}>
                                <span className='absolute end-0.5 top-0 bg-background/80 px-1 text-2xs leading-normal whitespace-nowrap text-foreground tabular-nums'>
                                    {text}
                                </span>
                            </span>
                        ))}
                    </span>
                    <span className={TEXT_CLASS} />
                </div>
            </div>
            <div aria-hidden='true' className='flex gap-3 font-mono text-2xs leading-normal text-muted-foreground tabular-nums'>
                <span className={NAME_CLASS} />
                <span className='relative h-4 min-w-0 flex-1'>
                    {scale.ticks.map((tick) => (
                        <span
                            key={tick}
                            className='absolute w-0 whitespace-nowrap'
                            style={{ insetInlineStart: `${placeOnScale(tick, scale) * 100}%` }}>
                            <span className='flex justify-center'>{writeTick(tick)}</span>
                        </span>
                    ))}
                </span>
                <span className={TEXT_CLASS} />
            </div>
            {chart.valueLabel === '' ? null : (
                <p className='truncate text-center text-2xs leading-normal text-muted-foreground'>{chart.valueLabel}</p>
            )}
        </div>
    )
}
