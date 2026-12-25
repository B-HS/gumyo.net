import { getKeyPolygonU, type Point } from '@entities/keyboard-studio/kle/geometry'
import type { KleKey } from '@entities/keyboard-studio/kle/types'

export type SelectionRect = { minX: number; minY: number; maxX: number; maxY: number }

export const toggleIndex = (indices: number[], index: number) =>
    indices.includes(index) ? indices.filter((entry) => entry !== index) : [...indices, index]

export const mergeIndices = (base: number[], extra: number[]) => [...new Set([...base, ...extra])]

export const createSelectionRect = (start: Point, end: Point): SelectionRect => ({
    minX: Math.min(start.x, end.x),
    minY: Math.min(start.y, end.y),
    maxX: Math.max(start.x, end.x),
    maxY: Math.max(start.y, end.y),
})

const toEdges = (polygon: Point[]) => polygon.map((start, index) => ({ start, end: polygon[(index + 1) % polygon.length] }))

const isPointInPolygon = (polygon: Point[], point: Point) =>
    toEdges(polygon).filter(
        ({ start, end }) => end.y > point.y !== start.y > point.y && point.x < ((start.x - end.x) * (point.y - end.y)) / (start.y - end.y) + end.x,
    ).length %
        2 ===
    1

const getOrientation = (a: Point, b: Point, c: Point) => (b.y - a.y) * (c.x - b.x) - (b.x - a.x) * (c.y - b.y)

const isPointInRect = (rect: SelectionRect, point: Point) =>
    point.x >= rect.minX && point.x <= rect.maxX && point.y >= rect.minY && point.y <= rect.maxY

const isOnSegment = (start: Point, point: Point, end: Point) => isPointInRect(createSelectionRect(start, end), point)

const hasSegmentIntersection = (a: Point, b: Point, c: Point, d: Point) => {
    const o1 = getOrientation(a, b, c)
    const o2 = getOrientation(a, b, d)
    const o3 = getOrientation(c, d, a)
    const o4 = getOrientation(c, d, b)

    if (o1 * o2 < 0 && o3 * o4 < 0) return true
    if (o1 === 0 && isOnSegment(a, c, b)) return true
    if (o2 === 0 && isOnSegment(a, d, b)) return true
    if (o3 === 0 && isOnSegment(c, a, d)) return true

    return o4 === 0 && isOnSegment(c, b, d)
}

const isPolygonTouchingRect = (polygon: Point[], rect: SelectionRect) => {
    const corners = [
        { x: rect.minX, y: rect.minY },
        { x: rect.maxX, y: rect.minY },
        { x: rect.maxX, y: rect.maxY },
        { x: rect.minX, y: rect.maxY },
    ]
    if (polygon.some((point) => isPointInRect(rect, point))) return true
    if (corners.some((corner) => isPointInPolygon(polygon, corner))) return true

    const rectEdges = toEdges(corners)
    return toEdges(polygon).some((edge) => rectEdges.some((rectEdge) => hasSegmentIntersection(edge.start, edge.end, rectEdge.start, rectEdge.end)))
}

export const findKeyIndexAt = (keys: KleKey[], point: Point) => {
    const index = keys.findLastIndex((key) => isPointInPolygon(getKeyPolygonU(key), point))
    return index === -1 ? null : index
}

export const findKeyIndicesInRect = (keys: KleKey[], rect: SelectionRect) =>
    keys.flatMap((key, index) => (isPolygonTouchingRect(getKeyPolygonU(key), rect) ? [index] : []))
