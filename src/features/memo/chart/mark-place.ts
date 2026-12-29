import type { ChartSpan } from '@entities/memo/database/chart'
import { type ChartScale, placeOnScale } from '@entities/memo/database/chart-scale'

/** Where a bar begins on the axis and how long it is, in percent. */
export const placeMark = ({ from, to }: ChartSpan, scale: ChartScale) => {
    const [start, end] = [placeOnScale(Math.min(from, to), scale), placeOnScale(Math.max(from, to), scale)]
    return { start: `${start * 100}%`, end: `${end * 100}%`, isDrawn: end > start, length: `${(end - start) * 100}%` }
}
