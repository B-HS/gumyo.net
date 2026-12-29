import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import type { ChartProps, DrawnGroup } from '@features/memo/chart/chart-drawing.type'
import { ChartFrame } from '@features/memo/chart/chart-frame'
import { ChartSlot } from '@features/memo/chart/chart-slot'
import { PLOT_HEIGHT_CLASS } from '@features/memo/chart/chart-size.constant'
import { createSlots } from '@features/memo/chart/chart-slots'
import { placeMark } from '@features/memo/chart/mark-place'

/** Bars that stand side by side, each of them made of one part for every series. */
export const ColumnChart: FC<ChartProps> = ({ drawing, onGroupOpen }) => {
    const { chart, groups, series, scale, label } = drawing
    const isSideBySide = chart.stack === 'side_by_side' && series.length > 1
    const { every, minWidth } = createSlots(groups.length, isSideBySide ? series.length : 1)
    const hasTotals = chart.hasLabels && every === 1 && !isSideBySide && !(chart.stack === 'percent' && series.length > 1)

    const renderMark = ({ spans, toneClass }: DrawnGroup, index: number) => {
        const span = spans[index]
        if (span === undefined) return null
        const { start, isDrawn, length } = placeMark(span, scale)
        if (!isDrawn) return null
        return (
            <span key={index} className='absolute inset-x-0' style={{ bottom: start, height: length }}>
                <span
                    data-slot='chart-mark'
                    className={cn(
                        'absolute inset-x-0 top-0 min-h-px bg-current group-hover:opacity-85',
                        !isSideBySide && span.from !== 0 ? 'bottom-0.5' : 'bottom-0',
                        series[index]?.toneClass ?? toneClass,
                    )}
                />
            </span>
        )
    }

    const renderBars = (drawn: DrawnGroup) => {
        if (isSideBySide)
            return (
                <span className='absolute inset-0 flex justify-center gap-0.5 px-1'>
                    {series.map(({ id }, index) => (
                        <span key={id} className='relative h-full max-w-6 min-w-0 flex-1'>
                            {renderMark(drawn, index)}
                        </span>
                    ))}
                </span>
            )
        const top = drawn.spans.reduce((highest, { to }) => Math.max(highest, to), 0)
        return (
            <span className='absolute inset-y-0 start-1/5 end-1/5 mx-auto max-w-6'>
                {drawn.spans.map((_, index) => renderMark(drawn, index))}
                {hasTotals ? (
                    <span
                        className='absolute inset-x-0 mb-1 flex justify-center text-2xs leading-none font-medium whitespace-nowrap text-foreground tabular-nums'
                        style={{ bottom: placeMark({ from: 0, to: top }, scale).end }}>
                        <span className='bg-background px-0.5'>{drawn.text}</span>
                    </span>
                ) : null}
            </span>
        )
    }

    return (
        <ChartFrame drawing={drawing} minWidth={minWidth}>
            <ol aria-label={label} className='relative flex'>
                {groups.map((drawn, index) => (
                    <ChartSlot
                        key={drawn.group.id}
                        drawn={drawn}
                        series={series}
                        index={index}
                        every={every}
                        heightClass={PLOT_HEIGHT_CLASS[chart.height]}
                        onOpen={onGroupOpen}>
                        {renderBars(drawn)}
                    </ChartSlot>
                ))}
            </ol>
        </ChartFrame>
    )
}
