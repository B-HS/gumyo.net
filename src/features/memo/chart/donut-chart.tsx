import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import type { ChartProps } from '@features/memo/chart/chart-drawing.type'

type DonutChartProps = ChartProps & { total: string; writeShare: (share: number) => string }

const SIZE_CLASS = { small: 'size-36', medium: 'size-52', large: 'size-72' } as const
const TOTAL_CLASS = { small: 'text-sm', medium: 'text-xl', large: 'text-2xl' } as const
const VIEW_SIZE = 42
const CENTER = VIEW_SIZE / 2
const WHOLE = 100
/** With this radius the way around is one hundred long. */
const RADIUS = WHOLE / (2 * Math.PI)
const GAP = 0.8

/** The parts of one whole, with their names and numbers beside it. */
export const DonutChart: FC<DonutChartProps> = ({ drawing: { chart, groups, label }, total, writeShare, onGroupOpen }) => {
    const slices = groups.filter(({ group }) => (group.value ?? 0) > 0)
    const whole = slices.reduce((sum, { group }) => sum + (group.value ?? 0), 0)
    const drawn = slices.map((slice, index) => ({
        ...slice,
        share: (slice.group.value ?? 0) / whole,
        before: slices.slice(0, index).reduce((sum, { group }) => sum + (group.value ?? 0), 0) / whole,
    }))

    return (
        <div className='flex flex-wrap items-center gap-x-8 gap-y-5'>
            <div aria-hidden='true' className={cn('relative shrink-0', SIZE_CLASS[chart.height])}>
                <svg viewBox={`0 0 ${VIEW_SIZE} ${VIEW_SIZE}`} className='size-full -rotate-90'>
                    {drawn.map(({ group, name, text, toneClass, share, before }) => {
                        const length = drawn.length === 1 ? WHOLE : Math.max(share * WHOLE - GAP, GAP / 2)
                        return (
                            <circle
                                key={group.id}
                                data-slot='chart-mark'
                                cx={CENTER}
                                cy={CENTER}
                                r={RADIUS}
                                strokeDasharray={`${length} ${WHOLE - length}`}
                                strokeDashoffset={-before * WHOLE}
                                onClick={() => onGroupOpen(group.id)}
                                className={cn('cursor-pointer fill-none stroke-current stroke-6 hover:opacity-85', toneClass)}>
                                <title>{`${name} ${text}`}</title>
                            </circle>
                        )
                    })}
                </svg>
                <span
                    className={cn(
                        'pointer-events-none absolute inset-0 flex items-center justify-center leading-none font-semibold',
                        TOTAL_CLASS[chart.height],
                    )}>
                    {total}
                </span>
            </div>
            <ol aria-label={label} className='flex min-w-56 flex-1 flex-col border-y border-border md:max-w-96'>
                {drawn.map(({ group, name, text, toneClass, share }) => (
                    <li key={group.id} className='flex border-b border-border last:border-b-0'>
                        <button
                            type='button'
                            onClick={() => onGroupOpen(group.id)}
                            className='flex h-9 min-w-0 flex-1 items-center gap-2.5 px-2 text-xs leading-normal transition-colors outline-none hover:bg-muted/60 focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset'>
                            <span aria-hidden='true' className={cn('size-2 shrink-0 bg-current', toneClass)} />
                            <span className='min-w-0 flex-1 truncate text-start'>{name}</span>
                            <span className='font-mono font-medium tabular-nums'>{text}</span>
                            <span className='w-14 text-end font-mono text-2xs text-muted-foreground tabular-nums'>{writeShare(share)}</span>
                        </button>
                    </li>
                ))}
            </ol>
        </div>
    )
}
