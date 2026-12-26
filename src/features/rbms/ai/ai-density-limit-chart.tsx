import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import type { AiProfile } from '@entities/rbms/ai-profile/ai-profile.schema'
import { formatAiRatio } from '@features/rbms/ai/format-ai-value'
import { clamp } from '@shared/lib/math'

export type AiDensityLimitChartProps = { density: AiProfile['density'] }

const VIEW = { WIDTH: 320, HEIGHT: 180 } as const
const PLOT = { LEFT: 30, RIGHT: 312, EX_TOP: 10, EX_BOTTOM: 118, BP_TOP: 132, BP_BOTTOM: 162, X_LABEL_Y: 174 } as const
const POINT_RADIUS = { MIN: 1.5, MAX: 6 } as const
const LABEL_FONT_SIZE = 8
const LABEL_LINE_GAP = 9
const LABEL_OFFSET = 2
const LABEL_FLIP_X = 230
const DEFAULT_BIN_WIDTH = 2
const X_TICK_STEP = 10
const EX_RANGE_PADDING = 0.02
const EX_RANGE_MIN_SPAN = 0.1
const BP_SCALE_MIN = 0.1
const BAR_GAP = 1
const DASH = '3 3'
const HALF = 0.5

/**
 * EX ratio by the density of the notes: a point per bin as large as its notes, the fitted line, the usual ratio of the player as a dashed line
 * and the three limits as upright lines. The small bars below are the BP rate of each bin. The label tells the limits.
 */
export const AiDensityLimitChart: FC<AiDensityLimitChartProps> = ({ density }) => {
    const { curve, baseline_ex, comfort_nps, limit_nps_ex, limit_nps_bp, max_seen_nps } = density
    const t = useTranslations('pages.ai.profile')
    const formatNps = (value: number | null) => (value === null ? t('none') : t('npsValue', { nps: value }))

    const bins = curve.map((bin) => ({ ...bin, to: bin.to_nps ?? bin.from_nps + DEFAULT_BIN_WIDTH }))
    const limits = [
        { key: 'comfort', value: comfort_nps, lineClassName: 'stroke-chart-2', label: t('chart.comfort') },
        { key: 'limitEx', value: limit_nps_ex, lineClassName: 'stroke-chart-1', label: t('chart.limitEx') },
        { key: 'limitBp', value: limit_nps_bp, lineClassName: 'stroke-chart-3', label: t('chart.limitBp') },
    ].flatMap(({ value, ...limit }) => (value === null ? [] : [{ ...limit, value }]))

    const maxNps = Math.max(DEFAULT_BIN_WIDTH, ...bins.map(({ to }) => to), ...limits.map(({ value }) => value))
    const getX = (nps: number) => PLOT.LEFT + (nps / maxNps) * (PLOT.RIGHT - PLOT.LEFT)
    const getCenterX = ({ from_nps, to }: (typeof bins)[number]) => getX((from_nps + to) * HALF)

    const ratios = [...bins.flatMap(({ ex_ratio, ex_fit }) => [ex_ratio, ex_fit]), ...(baseline_ex === null ? [] : [baseline_ex])]
    const minRatio = clamp(Math.min(...ratios) - EX_RANGE_PADDING, 0, 1)
    const maxRatio = clamp(Math.max(minRatio + EX_RANGE_MIN_SPAN, Math.max(...ratios) + EX_RANGE_PADDING), 0, 1)
    const getY = (ratio: number) => PLOT.EX_BOTTOM - ((ratio - minRatio) / (maxRatio - minRatio)) * (PLOT.EX_BOTTOM - PLOT.EX_TOP)

    const maxNotes = Math.max(1, ...bins.map(({ notes }) => notes))
    const getRadius = (notes: number) => POINT_RADIUS.MIN + Math.sqrt(notes / maxNotes) * (POINT_RADIUS.MAX - POINT_RADIUS.MIN)
    const maxBpRate = Math.max(BP_SCALE_MIN, ...bins.map(({ bp_rate }) => bp_rate))
    const ticks = Array.from({ length: Math.floor(maxNps / X_TICK_STEP) + 1 }, (_, index) => index * X_TICK_STEP)
    const axisLabels = [
        { key: 'max', y: PLOT.EX_TOP, text: formatAiRatio(maxRatio, 0) },
        { key: 'min', y: PLOT.EX_BOTTOM, text: formatAiRatio(minRatio, 0) },
        { key: 'bp', y: PLOT.BP_TOP + LABEL_FONT_SIZE, text: 'BP' },
    ]

    return (
        <svg
            role='img'
            aria-label={t('densityChartLabel', {
                comfort: formatNps(comfort_nps),
                limitEx: formatNps(limit_nps_ex),
                limitBp: formatNps(limit_nps_bp),
                maxSeen: formatNps(max_seen_nps),
            })}
            viewBox={`0 0 ${VIEW.WIDTH} ${VIEW.HEIGHT}`}
            className='h-auto w-full max-w-2xl'>
            {[PLOT.EX_BOTTOM, PLOT.BP_BOTTOM].map((y) => (
                <line key={y} x1={PLOT.LEFT} y1={y} x2={PLOT.RIGHT} y2={y} className='stroke-border' vectorEffect='non-scaling-stroke' />
            ))}
            {axisLabels.map(({ key, y, text }) => (
                <text key={key} x={PLOT.LEFT - LABEL_OFFSET} y={y} textAnchor='end' fontSize={LABEL_FONT_SIZE} className='fill-muted-foreground'>
                    {text}
                </text>
            ))}
            {ticks.map((tick) => (
                <text key={tick} x={getX(tick)} y={PLOT.X_LABEL_Y} textAnchor='middle' fontSize={LABEL_FONT_SIZE} className='fill-muted-foreground'>
                    {tick}
                </text>
            ))}
            {baseline_ex === null ? null : (
                <line
                    x1={PLOT.LEFT}
                    y1={getY(baseline_ex)}
                    x2={PLOT.RIGHT}
                    y2={getY(baseline_ex)}
                    strokeDasharray={DASH}
                    className='stroke-muted-foreground'
                    vectorEffect='non-scaling-stroke'
                />
            )}
            {limits.map(({ key, value, lineClassName, label }, index) => {
                const x = getX(value)
                const isFlipped = x > LABEL_FLIP_X

                return (
                    <g key={key}>
                        <line x1={x} y1={PLOT.EX_TOP} x2={x} y2={PLOT.BP_BOTTOM} className={lineClassName} vectorEffect='non-scaling-stroke' />
                        <text
                            x={isFlipped ? x - LABEL_OFFSET : x + LABEL_OFFSET}
                            y={PLOT.EX_TOP + LABEL_FONT_SIZE + index * LABEL_LINE_GAP}
                            textAnchor={isFlipped ? 'end' : 'start'}
                            fontSize={LABEL_FONT_SIZE}
                            className='fill-foreground stroke-card stroke-2 [paint-order:stroke]'>
                            {label} {value}
                        </text>
                    </g>
                )
            })}
            {bins.length > 1 ? (
                <polyline
                    points={bins.map((bin) => `${getCenterX(bin)},${getY(bin.ex_fit)}`).join(' ')}
                    fill='none'
                    className='stroke-chart-1'
                    vectorEffect='non-scaling-stroke'
                />
            ) : null}
            {bins.map((bin) => {
                const height = (bin.bp_rate / maxBpRate) * (PLOT.BP_BOTTOM - PLOT.BP_TOP)

                return (
                    <g key={bin.from_nps}>
                        <circle
                            cx={getCenterX(bin)}
                            cy={getY(bin.ex_ratio)}
                            r={getRadius(bin.notes)}
                            className='fill-chart-1/40 stroke-chart-1'
                            vectorEffect='non-scaling-stroke'
                        />
                        <rect
                            x={getX(bin.from_nps) + BAR_GAP}
                            y={PLOT.BP_BOTTOM - height}
                            width={Math.max(BAR_GAP, getX(bin.to) - getX(bin.from_nps) - 2 * BAR_GAP)}
                            height={height}
                            className='fill-chart-3/70'
                        />
                    </g>
                )
            })}
        </svg>
    )
}
