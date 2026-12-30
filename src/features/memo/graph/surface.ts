import { evaluate, type Variables } from '@features/memo/calculation/evaluate'

export type SurfaceTurn = { around: number; above: number }
export type SurfacePatch = { key: string; points: string; height: number }

export const FIRST_TURN: SurfaceTurn = { around: 0.6, above: 0.5 }
export const SURFACE_REACH = 5
const CELL_COUNT = 24
/** How high a surface stands, as a share of its width. */
const HEIGHT_SHARE = 0.6
const MAX_ABOVE = Math.PI / 2

export const turnSurface = ({ around, above }: SurfaceTurn, right: number, down: number): SurfaceTurn => ({
    around: around + right,
    above: Math.min(MAX_ABOVE, Math.max(-MAX_ABOVE, above + down)),
})

type Corner = { x: number; y: number; z: number }

/** The heights over the ground, and the lowest and the highest of them. A formula without a value somewhere has a hole there. */
export const measureSurface = (expression: string, constants: Variables) => {
    const heights = Array.from({ length: CELL_COUNT + 1 }, (_, row) =>
        Array.from({ length: CELL_COUNT + 1 }, (_corner, column) => {
            const place = (index: number) => (index / CELL_COUNT) * 2 * SURFACE_REACH - SURFACE_REACH
            return evaluate(expression, new Map([...constants, ['x', place(column)], ['y', place(row)]]))
        }),
    )
    const known = heights.flat().filter((height) => height !== null)
    return { heights, lowest: Math.min(...known), highest: Math.max(...known) }
}

export type SurfaceShape = ReturnType<typeof measureSurface>

const project = ({ x, y, z }: Corner, { around, above }: SurfaceTurn) => {
    const right = x * Math.cos(around) - y * Math.sin(around)
    const back = x * Math.sin(around) + y * Math.cos(around)
    return { right, up: z * Math.cos(above) + back * Math.sin(above), depth: back * Math.cos(above) - z * Math.sin(above) }
}

/** The cells of a surface as they are seen, the farthest first. All fits into a square of two by two around the middle. */
export const drawSurface = ({ heights, lowest, highest }: SurfaceShape, turn: SurfaceTurn): readonly SurfacePatch[] => {
    const range = highest - lowest || 1
    const share = (height: number) => (height - lowest) / range
    const corner = (row: number, column: number) => {
        const height = heights[row]?.[column] ?? null
        if (height === null) return null
        const ground = (index: number) => ((index / CELL_COUNT) * 2 - 1) * Math.SQRT1_2
        return { ...project({ x: ground(column), y: ground(row), z: (share(height) - 0.5) * HEIGHT_SHARE * 2 }, turn), height: share(height) }
    }
    return Array.from({ length: CELL_COUNT }, (_, row) =>
        Array.from({ length: CELL_COUNT }, (_cell, column) => {
            const corners = [corner(row, column), corner(row, column + 1), corner(row + 1, column + 1), corner(row + 1, column)].filter(
                (one) => one !== null,
            )
            if (corners.length < 4) return []
            return [
                {
                    key: `${row}-${column}`,
                    points: corners.map(({ right, up }) => `${right.toFixed(4)},${(-up).toFixed(4)}`).join(' '),
                    depth: corners.reduce((sum, { depth }) => sum + depth, 0),
                    height: corners.reduce((sum, { height }) => sum + height, 0) / corners.length,
                },
            ]
        }),
    )
        .flat(2)
        .toSorted((one, other) => other.depth - one.depth)
}
