import type { ChartGroup, ChartSpan } from '@entities/memo/database/chart'
import type { ChartScale } from '@entities/memo/database/chart-scale'
import type { MemoChart } from '@entities/memo/database/database.schema'

export type DrawnSeries = { id: string; name: string; toneClass: string }

/** `spans` and `texts` are in the order of the series. */
export type DrawnGroup = {
    group: ChartGroup
    name: string
    /** What the whole group comes to. */
    text: string
    spans: readonly ChartSpan[]
    texts: readonly string[]
    toneClass: string
}

export type DrawnLine = { value: number; text: string; toneClass: string }

/** A chart with everything written out, so that what draws it knows nothing about databases. */
export type ChartDrawing = {
    label: string
    chart: MemoChart
    scale: ChartScale
    groups: readonly DrawnGroup[]
    series: readonly DrawnSeries[]
    lines: readonly DrawnLine[]
    /** Writes the numbers beside the axis. */
    writeTick: (value: number) => string
}

export type ChartProps = { drawing: ChartDrawing; onGroupOpen: (id: string) => void }
