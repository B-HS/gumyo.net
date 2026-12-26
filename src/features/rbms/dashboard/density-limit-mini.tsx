import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import type { AiProfile } from '@entities/rbms/ai-profile/ai-profile.schema'
import { clamp } from '@shared/lib/math'

export type DensityLimitMiniProps = { density: AiProfile['density'] }

const VIEW = { WIDTH: 160, HEIGHT: 56 } as const
const PLOT = { LEFT: 4, RIGHT: 156, TOP: 4, BOTTOM: 52 } as const
const DEFAULT_BIN_WIDTH = 2
const EX_RANGE_PADDING = 0.02
const EX_RANGE_MIN_SPAN = 0.1
const POINT_RADIUS = 1.5
const DASH = '3 3'
const HALF = 0.5

/**
 * Small density limit chart of the weakness profile: the fitted EX line by notes per second, the player's baseline as a dashed line,
 * and the comfort and EX-limit densities as vertical lines. Its name lists the limits.
 */
export const DensityLimitMini: FC<DensityLimitMiniProps> = ({ density }) => {
    const t = useTranslations('pages.ai.profile')

    const getNpsText = (value: number | null) => (value === null ? t('none') : t('npsValue', { nps: value }))
    const bins = density.curve.map((bin) => ({ ...bin, center: (bin.from_nps + (bin.to_nps ?? bin.from_nps + DEFAULT_BIN_WIDTH)) * HALF }))
    const limits = [
        { key: 'comfort', nps: density.comfort_nps, className: 'stroke-chart-2' },
        { key: 'limitEx', nps: density.limit_nps_ex, className: 'stroke-chart-1' },
    ].flatMap(({ nps, ...limit }) => (nps === null ? [] : [{ ...limit, nps }]))
    const maxNps = Math.max(DEFAULT_BIN_WIDTH, ...bins.map(({ center }) => center), ...limits.map(({ nps }) => nps))
    const exValues = [...bins.map(({ ex_fit }) => ex_fit), ...(density.baseline_ex === null ? [] : [density.baseline_ex])]
    const minEx = clamp(Math.min(...exValues) - EX_RANGE_PADDING, 0, 1)
    const maxEx = clamp(Math.max(minEx + EX_RANGE_MIN_SPAN, Math.max(...exValues) + EX_RANGE_PADDING), 0, 1)

    const getX = (nps: number) => PLOT.LEFT + (nps / maxNps) * (PLOT.RIGHT - PLOT.LEFT)
    const getY = (ratio: number) => PLOT.BOTTOM - ((ratio - minEx) / (maxEx - minEx)) * (PLOT.BOTTOM - PLOT.TOP)

    return (
        <svg
            role='img'
            aria-label={t('densityChartLabel', {
                comfort: getNpsText(density.comfort_nps),
                limitEx: getNpsText(density.limit_nps_ex),
                limitBp: getNpsText(density.limit_nps_bp),
                maxSeen: getNpsText(density.max_seen_nps),
            })}
            viewBox={`0 0 ${VIEW.WIDTH} ${VIEW.HEIGHT}`}
            className='h-auto w-full max-w-sm'>
            <line x1={PLOT.LEFT} y1={PLOT.BOTTOM} x2={PLOT.RIGHT} y2={PLOT.BOTTOM} className='stroke-border' vectorEffect='non-scaling-stroke' />
            {density.baseline_ex === null ? null : (
                <line
                    x1={PLOT.LEFT}
                    y1={getY(density.baseline_ex)}
                    x2={PLOT.RIGHT}
                    y2={getY(density.baseline_ex)}
                    strokeDasharray={DASH}
                    className='stroke-muted-foreground'
                    vectorEffect='non-scaling-stroke'
                />
            )}
            {limits.map(({ key, nps, className }) => (
                <line
                    key={key}
                    x1={getX(nps)}
                    y1={PLOT.TOP}
                    x2={getX(nps)}
                    y2={PLOT.BOTTOM}
                    className={className}
                    vectorEffect='non-scaling-stroke'
                />
            ))}
            {bins.length > 1 ? (
                <polyline
                    points={bins.map(({ center, ex_fit }) => `${getX(center)},${getY(ex_fit)}`).join(' ')}
                    fill='none'
                    className='stroke-chart-1'
                    vectorEffect='non-scaling-stroke'
                />
            ) : null}
            {bins.map(({ from_nps, center, ex_ratio }) => (
                <circle key={from_nps} cx={getX(center)} cy={getY(ex_ratio)} r={POINT_RADIUS} className='fill-chart-1/50' />
            ))}
        </svg>
    )
}
