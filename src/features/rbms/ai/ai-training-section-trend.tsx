import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { AI_TRAINING_RANDOM_OFF, type AiTrainingChartDetail, type AiTrainingPlay } from '@entities/rbms/ai-training/ai-training.schema'
import { formatAiRatio } from '@features/rbms/ai/format-ai-value'
import { clamp } from '@shared/lib/math'
import { useAiTrainingFocusLabel } from '@shared/rbms/hooks/use-ai-weakness-label'
import { isAiTrainingPositionalKey } from '@shared/rbms/lib/ai-weakness-key'

type Section = AiTrainingChartDetail['sections'][number]

export type AiTrainingSectionTrendProps = {
    sections: readonly Section[]
    /** From the newest to the oldest, as the server sends them. */
    plays: readonly AiTrainingPlay[]
}

const VIEW = { WIDTH: 120, HEIGHT: 40 } as const
const PADDING = { X: 6, Y: 5 } as const
const POINT_RADIUS = 2
const EX_RANGE_PADDING = 0.02
const EX_RANGE_MIN_SPAN = 0.1
const HALF = 0.5

const listPoints = ({ index, focus_key }: Section, plays: readonly AiTrainingPlay[]) => {
    const isPositional = isAiTrainingPositionalKey(focus_key)

    return plays.flatMap(({ sections, random }, position) => {
        const ratio = sections?.find((result) => result.index === index)?.ex_ratio ?? null
        return ratio === null ? [] : [{ position, ratio, isDimmed: isPositional && random !== AI_TRAINING_RANDOM_OFF }]
    })
}

/**
 * EX of each section from the oldest play to the newest. A RANDOM option moves the notes of a section that trains a lane or a hand,
 * so such a play is a faint point that the line leaves out.
 */
export const AiTrainingSectionTrend: FC<AiTrainingSectionTrendProps> = ({ sections, plays }) => {
    const t = useTranslations('pages.ai.training.trend')
    const getFocusLabel = useAiTrainingFocusLabel()
    const orderedPlays = plays.toReversed()

    if (plays.every((play) => play.sections === null)) return <p className='text-xs leading-5 break-keep text-muted-foreground'>{t('empty')}</p>

    const renderSection = (section: Section) => {
        const position = section.index + 1
        const points = listPoints(section, orderedPlays)
        const trend = points.filter(({ isDimmed }) => !isDimmed)
        const ratios = points.map(({ ratio }) => ratio)
        const min = clamp(Math.min(...ratios) - EX_RANGE_PADDING, 0, 1)
        const max = clamp(Math.max(min + EX_RANGE_MIN_SPAN, Math.max(...ratios) + EX_RANGE_PADDING), 0, 1)
        const getX = (order: number) =>
            orderedPlays.length < 2 ? VIEW.WIDTH * HALF : PADDING.X + (order / (orderedPlays.length - 1)) * (VIEW.WIDTH - 2 * PADDING.X)
        const getY = (ratio: number) => VIEW.HEIGHT - PADDING.Y - ((ratio - min) / (max - min)) * (VIEW.HEIGHT - 2 * PADDING.Y)
        const [first, last] = [trend.at(0), trend.at(-1)]
        const summary =
            first && last ? t('summary', { first: formatAiRatio(first.ratio), last: formatAiRatio(last.ratio), plays: trend.length }) : t('noTrend')

        return (
            <li key={section.index} className='flex min-w-0 flex-col gap-1 border border-border p-3'>
                <p className='text-xs leading-4 font-medium break-keep'>
                    {t('sectionTitle', { index: position, focus: getFocusLabel(section.focus_key) })}
                </p>
                {points.length === 0 ? (
                    <p className='text-2xs leading-4 text-muted-foreground'>{t('noPoints')}</p>
                ) : (
                    <svg
                        role='img'
                        aria-label={t('chartLabel', { index: position, summary })}
                        viewBox={`0 0 ${VIEW.WIDTH} ${VIEW.HEIGHT}`}
                        className='h-10 w-full'>
                        {trend.length > 1 ? (
                            <polyline
                                points={trend.map((point) => `${getX(point.position)},${getY(point.ratio)}`).join(' ')}
                                fill='none'
                                className='stroke-chart-1'
                                vectorEffect='non-scaling-stroke'
                            />
                        ) : null}
                        {points.map((point) => (
                            <circle
                                key={point.position}
                                cx={getX(point.position)}
                                cy={getY(point.ratio)}
                                r={POINT_RADIUS}
                                data-dimmed={point.isDimmed}
                                className={point.isDimmed ? 'fill-muted-foreground/30' : 'fill-chart-1'}
                            />
                        ))}
                    </svg>
                )}
                <p className='text-2xs leading-4 text-muted-foreground tabular-nums'>{summary}</p>
            </li>
        )
    }

    return (
        <ul aria-label={t('listLabel')} className='grid gap-2 sm:grid-cols-2 xl:grid-cols-3'>
            {sections.map(renderSection)}
        </ul>
    )
}
