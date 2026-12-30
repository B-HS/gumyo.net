import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import type { Replay } from '@entities/rbms/replay/replay.schema'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'

export type ReplayWaterfallProps = Pick<Replay, 'events'> & { durationUs: number }

const LANE_HEIGHT_PX = 26
const LANE_GAP_PX = 2
const HEADER_WIDTH_PX = 64
const PIXELS_PER_SECOND = 96
const MIN_TRACK_WIDTH_PX = 720
const EVENT_WIDTH_PX = 3
const LABEL_SIZE_PX = 11
const MICROSECONDS_PER_SECOND = 1_000_000
const SCRATCH_LANE = 0
const SCRATCH_LABEL = 'SC'

export const MAX_RENDERED_REPLAY_EVENTS = 4000

const getLaneY = (index: number) => index * (LANE_HEIGHT_PX + LANE_GAP_PX)

/** Every press and release of a replay: one row per lane, with the time from left to right. Only the first events of a very long one are drawn. */
export const ReplayWaterfall: FC<ReplayWaterfallProps> = ({ events, durationUs }) => {
    const t = useTranslations('browse.replay')

    const renderedEvents = events.slice(0, MAX_RENDERED_REPLAY_EVENTS)
    const lanes = [...new Set(renderedEvents.map(({ lane }) => lane))].toSorted((first, second) => first - second)
    const laneIndexes = new Map(lanes.map((lane, index) => [lane, index]))
    const durationSeconds = Math.max(durationUs / MICROSECONDS_PER_SECOND, 1)
    const trackWidth = Math.max(MIN_TRACK_WIDTH_PX, Math.ceil(durationSeconds * PIXELS_PER_SECOND))
    const width = HEADER_WIDTH_PX + trackWidth
    const height = getLaneY(lanes.length)

    return (
        <ScrollFrame data-slot='replay-waterfall' orientation='horizontal'>
            <svg
                width={width}
                height={height}
                viewBox={`0 0 ${width} ${height}`}
                role='img'
                aria-label={t('waterfallLabel', { lanes: lanes.length, events: renderedEvents.length, seconds: durationSeconds.toFixed(1) })}>
                {lanes.map((lane, index) => (
                    <g key={lane}>
                        <rect x={HEADER_WIDTH_PX} y={getLaneY(index)} width={trackWidth} height={LANE_HEIGHT_PX} className='fill-muted' />
                        <text
                            x={0}
                            y={getLaneY(index) + LANE_HEIGHT_PX / 2}
                            dominantBaseline='middle'
                            fontSize={LABEL_SIZE_PX}
                            className='fill-muted-foreground font-mono'>
                            {lane === SCRATCH_LANE ? SCRATCH_LABEL : lane}
                        </text>
                    </g>
                ))}
                {Array.from({ length: Math.ceil(durationSeconds) }, (_, second) => (
                    <line
                        key={second}
                        x1={HEADER_WIDTH_PX + second * PIXELS_PER_SECOND}
                        x2={HEADER_WIDTH_PX + second * PIXELS_PER_SECOND}
                        y1={0}
                        y2={height}
                        strokeWidth={1}
                        className='stroke-border'
                    />
                ))}
                {renderedEvents.map(({ t_us: timeUs, lane, press }, index) => (
                    <rect
                        key={`${index}-${lane}-${timeUs}`}
                        x={HEADER_WIDTH_PX + (timeUs / MICROSECONDS_PER_SECOND) * PIXELS_PER_SECOND}
                        y={getLaneY(laneIndexes.get(lane) ?? 0)}
                        width={EVENT_WIDTH_PX}
                        height={LANE_HEIGHT_PX}
                        className={press ? 'fill-chart-2' : 'fill-chart-4'}
                    />
                ))}
            </svg>
        </ScrollFrame>
    )
}
