export type Point = {
    x: number
    y: number
}

export type Quad = readonly [Point, Point, Point, Point]

export type QuadSize = {
    width: number
    height: number
}

export type Matrix3 = readonly [number, number, number, number, number, number, number, number, number]

const HOMOGRAPHY_UNKNOWN_COUNT = 8
const AUGMENTED_ROW_LENGTH = 9
const PIVOT_EPSILON = 1e-12

const distance = (a: Point, b: Point) => Math.hypot(b.x - a.x, b.y - a.y)

/**
 * Orders four corners as top-left, top-right, bottom-right, bottom-left.
 * Mirrors the x-sort and distance heuristic used by OpenCV-Document-Scanner.
 */
export const orderPoints = (points: readonly Point[]): Quad => {
    if (points.length !== 4) {
        throw new Error('four-points-required')
    }

    const [first, second, third, fourth] = points
    if (!first || !second || !third || !fourth) {
        throw new Error('four-points-required')
    }

    const sortedByX = [first, second, third, fourth].sort((a, b) => a.x - b.x || a.y - b.y)
    const leftMost = sortedByX.slice(0, 2).sort((a, b) => a.y - b.y)
    const rightMost = sortedByX.slice(2)
    const [topLeft, bottomLeft] = leftMost

    if (!topLeft || !bottomLeft) {
        throw new Error('four-points-required')
    }

    const [bottomRight, topRight] = rightMost.sort((a, b) => distance(topLeft, b) - distance(topLeft, a))

    if (!bottomRight || !topRight) {
        throw new Error('four-points-required')
    }

    return [topLeft, topRight, bottomRight, bottomLeft]
}

/**
 * Computes the destination rectangle for a scan.
 * Uses the same corner-distance formula as four_point_transform in the reference repository.
 */
export const measureQuad = ([topLeft, topRight, bottomRight, bottomLeft]: Quad): QuadSize => {
    const width = Math.max(distance(bottomRight, bottomLeft), distance(topRight, topLeft))
    const height = Math.max(distance(topRight, bottomRight), distance(topLeft, bottomLeft))

    return {
        width: Math.max(1, Math.trunc(width)),
        height: Math.max(1, Math.trunc(height)),
    }
}

/**
 * Solves the projective transform that maps four source corners to four destination corners.
 */
export const solveHomography = (source: Quad, destination: Quad): Matrix3 => {
    const matrix = new Float64Array(HOMOGRAPHY_UNKNOWN_COUNT * AUGMENTED_ROW_LENGTH)

    for (let index = 0; index < 4; index += 1) {
        const point = source[index]
        const target = destination[index]

        if (!point || !target) {
            throw new Error('four-points-required')
        }

        const firstRow = index * 2
        const secondRow = firstRow + 1
        const firstOffset = firstRow * AUGMENTED_ROW_LENGTH
        const secondOffset = secondRow * AUGMENTED_ROW_LENGTH

        matrix[firstOffset] = point.x
        matrix[firstOffset + 1] = point.y
        matrix[firstOffset + 2] = 1
        matrix[firstOffset + 6] = -point.x * target.x
        matrix[firstOffset + 7] = -point.y * target.x
        matrix[firstOffset + 8] = target.x

        matrix[secondOffset + 3] = point.x
        matrix[secondOffset + 4] = point.y
        matrix[secondOffset + 5] = 1
        matrix[secondOffset + 6] = -point.x * target.y
        matrix[secondOffset + 7] = -point.y * target.y
        matrix[secondOffset + 8] = target.y
    }

    for (let column = 0; column < HOMOGRAPHY_UNKNOWN_COUNT; column += 1) {
        let pivotRow = column
        let pivotValue = Math.abs(matrix[column * AUGMENTED_ROW_LENGTH + column])

        for (let row = column + 1; row < HOMOGRAPHY_UNKNOWN_COUNT; row += 1) {
            const candidate = Math.abs(matrix[row * AUGMENTED_ROW_LENGTH + column])
            if (candidate > pivotValue) {
                pivotValue = candidate
                pivotRow = row
            }
        }

        if (pivotValue < PIVOT_EPSILON) {
            throw new Error('singular-homography')
        }

        if (pivotRow !== column) {
            for (let offset = 0; offset < AUGMENTED_ROW_LENGTH; offset += 1) {
                const current = column * AUGMENTED_ROW_LENGTH + offset
                const target = pivotRow * AUGMENTED_ROW_LENGTH + offset
                const swapped = matrix[current]
                matrix[current] = matrix[target]
                matrix[target] = swapped
            }
        }

        const pivot = matrix[column * AUGMENTED_ROW_LENGTH + column]

        for (let row = 0; row < HOMOGRAPHY_UNKNOWN_COUNT; row += 1) {
            if (row === column) {
                continue
            }

            const factor = matrix[row * AUGMENTED_ROW_LENGTH + column] / pivot

            if (factor === 0) {
                continue
            }

            for (let offset = column; offset < AUGMENTED_ROW_LENGTH; offset += 1) {
                matrix[row * AUGMENTED_ROW_LENGTH + offset] -= factor * matrix[column * AUGMENTED_ROW_LENGTH + offset]
            }
        }
    }

    const value = (index: number) => matrix[index * AUGMENTED_ROW_LENGTH + HOMOGRAPHY_UNKNOWN_COUNT] / matrix[index * AUGMENTED_ROW_LENGTH + index]

    return [value(0), value(1), value(2), value(3), value(4), value(5), value(6), value(7), 1]
}
