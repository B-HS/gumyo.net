import { evaluate, type Variables } from '@features/memo/calculation/evaluate'

/** What a graph shows: its middle, and how many pixels one is. */
export type PlaneView = { x: number; y: number; scale: number }
export type PlaneSize = { width: number; height: number }

export const FIRST_VIEW: PlaneView = { x: 0, y: 0, scale: 40 }
const SCALES = { min: 0.001, max: 100_000 } as const
const SAMPLE_PX = 2
const TICK_PX = 64
const TICK_STEPS = [1, 2, 5, 10] as const
/** A line that jumps farther than this many times the height of the graph has a gap there. */
const JUMP = 4

export const toPlaneX = ({ x, scale }: PlaneView, { width }: PlaneSize, value: number) => width / 2 + (value - x) * scale
export const toPlaneY = ({ y, scale }: PlaneView, { height }: PlaneSize, value: number) => height / 2 - (value - y) * scale

export const movePlane = (view: PlaneView, left: number, up: number): PlaneView => ({
    ...view,
    x: view.x - left / view.scale,
    y: view.y + up / view.scale,
})

/** Goes in or out. What is under the point, measured from the middle, stays there. */
export const zoomPlane = (view: PlaneView, factor: number, point: { x: number; y: number } = { x: 0, y: 0 }): PlaneView => {
    const scale = Math.min(SCALES.max, Math.max(SCALES.min, view.scale * factor))
    return { x: view.x + point.x / view.scale - point.x / scale, y: view.y - point.y / view.scale + point.y / scale, scale }
}

/** The numbers beside an axis, round ones that are not too close to each other. */
export const listTicks = (middle: number, scale: number, length: number): readonly number[] => {
    const wanted = TICK_PX / scale
    const power = 10 ** Math.floor(Math.log10(wanted))
    const step = (TICK_STEPS.find((size) => size * power >= wanted) ?? 10) * power
    const first = Math.ceil((middle - length / 2 / scale) / step)
    const last = Math.floor((middle + length / 2 / scale) / step)
    return Array.from({ length: Math.max(0, last - first + 1) }, (_, index) => Number(((first + index) * step).toPrecision(12)))
}

/** The path of a formula. It has a gap wherever the formula has no value or leaps, as `1 / x` does at 0. */
export const drawCurve = (expression: string, constants: Variables, view: PlaneView, size: PlaneSize) => {
    const limit = size.height * JUMP
    const points = Array.from({ length: Math.floor(size.width / SAMPLE_PX) + 1 }, (_, index) => {
        const left = index * SAMPLE_PX
        const value = evaluate(expression, new Map([...constants, ['x', view.x + (left - size.width / 2) / view.scale]]))
        const top = value === null ? null : toPlaneY(view, size, value)
        return top === null || !Number.isFinite(top) ? null : { left, top: Math.min(limit * 2, Math.max(-limit * 2, top)) }
    })
    return points
        .map((point, index) => {
            if (point === null) return ''
            const former = points[index - 1] ?? null
            const isGap = former === null || Math.abs(former.top - point.top) > limit
            return `${isGap ? 'M' : 'L'}${point.left} ${point.top.toFixed(1)}`
        })
        .join('')
}
