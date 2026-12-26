'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { clamp, toPercent } from '@shared/lib/math'

export type AiSegmentChartSegment = { id: string; bp: number; gauge: number | null; isProblem: boolean; hasBpRun: boolean }
export type AiSegmentChartProps = {
    segments: readonly AiSegmentChartSegment[]
    gaugeMax: number
    selectedId: string | null
    onSelect: (id: string) => void
}

const VIEW_SIZE = 100
const MIN_BAR_PERCENT = 2
const BAR_CENTER = 0.5

/** One play as a bar of BP per segment, the gauge at the end of each as a line and a triangle where a run of BAD and POOR starts. A bar selects its segment. */
export const AiSegmentChart: FC<AiSegmentChartProps> = ({ segments, gaugeMax, selectedId, onSelect }) => {
    const t = useTranslations('pages.ai.segmentChart')
    const maxBp = Math.max(1, ...segments.map(({ bp }) => bp))
    const points = segments.flatMap(({ gauge }, index) =>
        gauge === null ? [] : [`${toPercent(index + BAR_CENTER, segments.length)},${VIEW_SIZE - clamp(toPercent(gauge, gaugeMax), 0, VIEW_SIZE)}`],
    )

    return (
        <div data-slot='ai-segment-chart' className='relative h-28 w-full border-b border-border'>
            <ul aria-label={t('bpBySegment')} className='flex h-full items-end gap-px'>
                {segments.map(({ id, bp, isProblem, hasBpRun }) => (
                    <li key={id} className='relative flex h-full min-w-0 flex-1 items-end'>
                        {hasBpRun ? (
                            <svg
                                aria-hidden='true'
                                viewBox='0 0 8 6'
                                className='absolute top-0 left-1/2 h-1.5 w-2 max-w-full -translate-x-1/2 fill-destructive'>
                                <polygon points='0,0 8,0 4,6' />
                            </svg>
                        ) : null}
                        <button
                            type='button'
                            aria-label={hasBpRun ? `${id} BP ${bp} · ${t('bpRunStart')}` : `${id} BP ${bp}`}
                            aria-pressed={selectedId === id}
                            onClick={() => onSelect(id)}
                            className={cn(
                                'w-full cursor-pointer',
                                isProblem ? 'bg-destructive/70' : 'bg-muted-foreground/40',
                                selectedId === id && 'ring-2 ring-primary',
                            )}
                            style={{ height: `${Math.max(MIN_BAR_PERCENT, toPercent(bp, maxBp))}%` }}
                        />
                    </li>
                ))}
            </ul>
            {points.length > 1 ? (
                <svg
                    aria-hidden='true'
                    viewBox={`0 0 ${VIEW_SIZE} ${VIEW_SIZE}`}
                    preserveAspectRatio='none'
                    className='pointer-events-none absolute inset-0 size-full'>
                    <polyline points={points.join(' ')} fill='none' className='stroke-primary' vectorEffect='non-scaling-stroke' />
                </svg>
            ) : null}
        </div>
    )
}
