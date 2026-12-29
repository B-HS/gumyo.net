import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { type ChartPoint, createLinePath, placeOnScale } from '@entities/memo/database/chart-scale'
import type { ChartProps } from '@features/memo/chart/chart-drawing.type'
import { ChartFrame } from '@features/memo/chart/chart-frame'
import { ChartSlot } from '@features/memo/chart/chart-slot'
import { PLOT_HEIGHT_CLASS } from '@features/memo/chart/chart-size.constant'
import { createSlots } from '@features/memo/chart/chart-slots'

const WHOLE = 100
const MAX_DOTS = 31

/** Points in a row with nothing missing between them. A line does not go over a gap, because nobody knows what is there. */
const listRuns = (points: readonly (ChartPoint | null)[]) =>
    points.reduce<readonly (readonly ChartPoint[])[]>((runs, point, index) => {
        if (point === null) return runs
        const isNew = index === 0 || points[index - 1] === null
        return isNew ? [...runs, [point]] : [...runs.slice(0, -1), [...(runs.at(-1) ?? []), point]]
    }, [])

/** One line for every series. */
export const LineChart: FC<ChartProps> = ({ drawing, onGroupOpen }) => {
    const { chart, groups, series, scale, label } = drawing
    const { every, minWidth } = createSlots(groups.length)
    const heightClass = PLOT_HEIGHT_CLASS[chart.height]
    const base = WHOLE - placeOnScale(0, scale) * WHOLE

    const drawn = series.map(({ id, toneClass }, index) => {
        const points = groups.map(({ group }, place) => {
            const value = group.parts[index]?.value
            if (value === null || value === undefined) return null
            return { x: ((place + 0.5) / groups.length) * WHOLE, y: WHOLE - placeOnScale(value, scale) * WHOLE }
        })
        return { id, toneClass, points, runs: listRuns(points) }
    })

    return (
        <ChartFrame drawing={drawing} minWidth={minWidth}>
            <div aria-hidden='true' className={cn('pointer-events-none absolute inset-x-0 top-0 z-1', heightClass)}>
                <svg viewBox={`0 0 ${WHOLE} ${WHOLE}`} preserveAspectRatio='none' className='absolute inset-0 size-full overflow-visible'>
                    {drawn.map(({ id, toneClass, runs }) => (
                        <g key={id} className={toneClass}>
                            {runs.map((run) => {
                                const [first, last] = [run[0], run.at(-1)]
                                if (first === undefined || last === undefined) return null
                                const path = createLinePath(run, chart.isSmooth)
                                return (
                                    <g key={first.x}>
                                        {chart.isFilled ? (
                                            <path d={`${path}L${last.x} ${base}L${first.x} ${base}Z`} className='fill-current opacity-10' />
                                        ) : null}
                                        <path
                                            d={path}
                                            data-slot='chart-mark'
                                            className='fill-none stroke-current stroke-2'
                                            strokeLinejoin='round'
                                            vectorEffect='non-scaling-stroke'
                                        />
                                    </g>
                                )
                            })}
                        </g>
                    ))}
                </svg>
                {groups.length > MAX_DOTS
                    ? null
                    : drawn.map(({ id, toneClass, points }) =>
                          points.map((point) =>
                              point === null ? null : (
                                  <span
                                      key={`${id} ${point.x}`}
                                      className={cn('absolute size-2 -translate-1/2 bg-current ring-2 ring-background', toneClass)}
                                      style={{ left: `${point.x}%`, top: `${point.y}%` }}
                                  />
                              ),
                          ),
                      )}
            </div>
            <ol aria-label={label} className='relative flex'>
                {groups.map((group, index) => (
                    <ChartSlot
                        key={group.group.id}
                        drawn={group}
                        series={series}
                        index={index}
                        every={every}
                        heightClass={heightClass}
                        onOpen={onGroupOpen}>
                        <span className='absolute inset-y-0 start-1/2 hidden border-s border-muted-foreground/60 group-hover:block group-focus-visible:block' />
                    </ChartSlot>
                ))}
            </ol>
        </ChartFrame>
    )
}
