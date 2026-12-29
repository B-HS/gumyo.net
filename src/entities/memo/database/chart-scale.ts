/** What the axis of a chart goes from and to, with the numbers that stand beside it. */
export type ChartScale = { min: number; max: number; ticks: readonly number[] }

const TICKS = 4
const STEPS = [1, 2, 5, 10] as const
const TEN = 10
const DECIMALS = 12

/** Tenths cannot be added up without a rest. */
const clean = (value: number) => Number(value.toPrecision(DECIMALS))

/** A step that is easy to count in, not smaller than wanted. */
const findStep = (wanted: number) => {
    const size = TEN ** Math.floor(Math.log10(wanted))
    return clean((STEPS.find((step) => step * size >= wanted * (1 - Number.EPSILON)) ?? TEN) * size)
}

/**
 * Finds round numbers around the values. Nothing is always a part of it, because bars that begin elsewhere lie about their size,
 * unless somebody has said where the axis begins or ends. `smallestStep` is one for things that have no halves.
 */
export const createChartScale = (
    values: readonly number[],
    { min, max, smallestStep = 0 }: { min?: number | null; max?: number | null; smallestStep?: number } = {},
): ChartScale => {
    const lowest = min ?? values.reduce((least, value) => Math.min(least, value), 0)
    const wanted = max ?? values.reduce((most, value) => Math.max(most, value), 0)
    const highest = wanted > lowest ? wanted : lowest + 1
    const step = Math.max(findStep((highest - lowest) / TICKS), smallestStep)
    const first = min ?? clean(Math.floor(lowest / step) * step)
    const last = max !== null && max !== undefined && max > lowest ? max : clean(Math.ceil(highest / step) * step)
    const start = Math.ceil(clean(first / step))
    const count = Math.floor(clean(last / step)) - start + 1
    return { min: first, max: last, ticks: Array.from({ length: Math.max(count, 0) }, (_, index) => clean((start + index) * step)) }
}

/** Where a value stands on the axis, from zero to one. */
export const placeOnScale = (value: number, { min, max }: ChartScale) => Math.min(1, Math.max(0, (value - min) / (max - min)))

export type ChartPoint = { x: number; y: number }

const write = (value: number) => `${clean(value)}`

/** A line through points. The smooth one never goes beyond two points that follow each other, so that it shows no peak that is not there. */
export const createLinePath = (points: readonly ChartPoint[], isSmooth: boolean) => {
    const slopes = points.slice(1).map((point, index) => (point.y - (points[index]?.y ?? 0)) / (point.x - (points[index]?.x ?? 0)))
    const tangents = points.map((_, index) => {
        const [before, after] = [slopes[index - 1], slopes[index]]
        if (before === undefined || after === undefined) return before ?? after ?? 0
        return before * after <= 0 ? 0 : (2 * before * after) / (before + after)
    })
    return points
        .map((point, index) => {
            const former = points[index - 1]
            if (former === undefined) return `M${write(point.x)} ${write(point.y)}`
            if (!isSmooth) return `L${write(point.x)} ${write(point.y)}`
            const third = (point.x - former.x) / 3
            const [out, into] = [former.y + (tangents[index - 1] ?? 0) * third, point.y - (tangents[index] ?? 0) * third]
            return `C${write(former.x + third)} ${write(out)} ${write(point.x - third)} ${write(into)} ${write(point.x)} ${write(point.y)}`
        })
        .join('')
}
