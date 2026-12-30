import type { DrawingItem, DrawingPen, DrawingShapeItem, DrawingStroke, DrawingText } from '@features/memo/drawing/drawing'

export type Place = { x: number; y: number }
export type Box = { left: number; top: number; right: number; bottom: number }
type Point = Place & { pressure: number }

const POINT_LENGTH = 3
export const MARKER_SCALE = 4
const CRAYON_SCALE = 2.5
export const TEXT_LINE_HEIGHT = 1.3
/** How wide a character is beside its height: one of Korean or Japanese, and any other. */
const WIDE_CHARACTER = 0.92
const NARROW_CHARACTER = 0.56
const WIDE_PATTERN = /[\u1100-\u11ff\u2e80-\u9fff\uac00-\ud7af\uff00-\uff60]/
const MIN_CLOSED_LENGTH = 60
const CLOSED_SHARE = 0.18
const STRAIGHT_SHARE = 0.06
/** An ellipse fills 0.785 of the box around it, and a rectangle all of it. */
const RECTANGLE_SHARE = 0.89
const MIN_FILLED_SHARE = 0.62

export const getStrokeWidth = (tool: DrawingPen, size: number) => size * ({ marker: MARKER_SCALE, crayon: CRAYON_SCALE }[tool as string] ?? 1)

export const listPoints = ({ points }: Pick<DrawingStroke, 'points'>): readonly Point[] =>
    Array.from({ length: Math.floor(points.length / POINT_LENGTH) }, (_, index) => ({
        x: points[index * POINT_LENGTH] ?? 0,
        y: points[index * POINT_LENGTH + 1] ?? 0,
        pressure: points[index * POINT_LENGTH + 2] ?? 1,
    }))

const writePoints = (points: readonly Point[]) => points.flatMap(({ x, y, pressure }) => [x, y, pressure])

const getDistance = (from: Place, to: Place, { x, y }: Place) => {
    const length = (to.x - from.x) ** 2 + (to.y - from.y) ** 2
    const share = length === 0 ? 0 : Math.max(0, Math.min(1, ((x - from.x) * (to.x - from.x) + (y - from.y) * (to.y - from.y)) / length))
    return Math.hypot(x - from.x - share * (to.x - from.x), y - from.y - share * (to.y - from.y))
}

const getPathDistance = (points: readonly Place[], place: Place) =>
    points.reduce((nearest, point, index) => Math.min(nearest, getDistance(points[Math.max(0, index - 1)] ?? point, point, place)), Infinity)

const getTextWidth = ({ text, size }: DrawingText) =>
    Math.max(
        size,
        ...text
            .split('\n')
            .map((line) => [...line].reduce((width, letter) => width + size * (WIDE_PATTERN.test(letter) ? WIDE_CHARACTER : NARROW_CHARACTER), 0)),
    )

const toBox = (places: readonly Place[], margin = 0): Box => ({
    left: Math.min(...places.map(({ x }) => x)) - margin,
    top: Math.min(...places.map(({ y }) => y)) - margin,
    right: Math.max(...places.map(({ x }) => x)) + margin,
    bottom: Math.max(...places.map(({ y }) => y)) + margin,
})

/** The box around one thing. */
export const getItemBox = (item: DrawingItem): Box => {
    if (item.type === 'stroke') return toBox(listPoints(item), getStrokeWidth(item.tool, item.size) / 2)
    const { x, y } = item
    if (item.type === 'text')
        return { left: x, top: y, right: x + getTextWidth(item), bottom: y + item.text.split('\n').length * item.size * TEXT_LINE_HEIGHT }
    return toBox(
        [
            { x, y },
            { x: x + item.width, y: y + item.height },
        ],
        item.type === 'shape' ? item.size / 2 : 0,
    )
}

/** The box around several things, or `null` around nothing. */
export const getItemsBox = (items: readonly DrawingItem[]): Box | null => {
    const boxes = items.map(getItemBox)
    return boxes.length === 0
        ? null
        : toBox(
              boxes.flatMap(({ left, top, right, bottom }) => [
                  { x: left, y: top },
                  { x: right, y: bottom },
              ]),
          )
}

const isInBox = ({ left, top, right, bottom }: Box, { x, y }: Place, margin = 0) =>
    x >= left - margin && x <= right + margin && y >= top - margin && y <= bottom + margin

/** The corners of a shape, and for an ellipse many places on it. */
export const listOutline = ({ shape, x, y, width, height }: DrawingShapeItem): readonly Place[] => {
    const end = { x: x + width, y: y + height }
    if (shape === 'line' || shape === 'arrow') return [{ x, y }, end]
    if (shape === 'rectangle') return [{ x, y }, { x: end.x, y }, end, { x, y: end.y }, { x, y }]
    const steps = 48
    return Array.from({ length: steps + 1 }, (_, index) => ({
        x: x + (width / 2) * (1 + Math.cos((index / steps) * 2 * Math.PI)),
        y: y + (height / 2) * (1 + Math.sin((index / steps) * 2 * Math.PI)),
    }))
}

const isTouched = (item: DrawingItem, place: Place, radius: number) => {
    if (item.type === 'stroke') return getPathDistance(listPoints(item), place) <= radius + getStrokeWidth(item.tool, item.size) / 2
    if (item.type === 'shape') return getPathDistance(listOutline(item), place) <= radius + item.size / 2
    return isInBox(getItemBox(item), place, radius)
}

/** Takes away the things that a point touches, each as a whole. Pictures stay. */
export const eraseAt = (items: readonly DrawingItem[], place: Place, radius: number) =>
    items.filter((item) => item.type === 'picture' || !isTouched(item, place, radius))

const splitStroke = (stroke: DrawingStroke, place: Place, radius: number): readonly DrawingStroke[] => {
    if (!isTouched(stroke, place, radius)) return [stroke]
    const reach = radius + getStrokeWidth(stroke.tool, stroke.size) / 2
    /** Long steps get places between them, so that a gap is only as wide as the eraser. */
    const points = listPoints(stroke).flatMap((point, index, all) => {
        const last = all[index - 1]
        if (last === undefined) return [point]
        const steps = Math.max(1, Math.ceil(Math.hypot(point.x - last.x, point.y - last.y) / (radius / 2)))
        return Array.from({ length: steps }, (_, step) => {
            const share = (step + 1) / steps
            return {
                x: last.x + (point.x - last.x) * share,
                y: last.y + (point.y - last.y) * share,
                pressure: last.pressure + (point.pressure - last.pressure) * share,
            }
        })
    })
    const parts = points.reduce<Point[][]>(
        (found, point) => {
            if (Math.hypot(point.x - place.x, point.y - place.y) <= reach) return found.at(-1)?.length === 0 ? found : [...found, []]
            return [...found.slice(0, -1), [...(found.at(-1) ?? []), point]]
        },
        [[]],
    )
    return parts.filter((part) => part.length > 0).map((part) => ({ ...stroke, points: writePoints(part) }))
}

/** Takes away only what is below the eraser. A stroke can fall into two. Anything but a stroke goes as a whole. */
export const erasePartAt = (items: readonly DrawingItem[], place: Place, radius: number) =>
    items.flatMap((item): readonly DrawingItem[] => {
        if (item.type === 'stroke') return splitStroke(item, place, radius)
        return item.type === 'picture' || !isTouched(item, place, radius) ? [item] : []
    })

const listWithGroup = (items: readonly DrawingItem[], indexes: readonly number[]) => {
    const groups = new Set(indexes.flatMap((index) => items[index]?.group ?? []))
    return items.flatMap(({ group }, index) => (indexes.includes(index) || (group !== undefined && groups.has(group)) ? [index] : []))
}

/** The topmost thing at a place with the rest of its group. */
export const findAt = (items: readonly DrawingItem[], place: Place, radius: number) => {
    const index = items.findLastIndex((item) => isTouched(item, place, radius))
    return index === -1 ? [] : listWithGroup(items, [index])
}

const isInside = (outline: readonly Place[], { x, y }: Place) =>
    outline.reduce((isIn, to, index) => {
        const from = outline.at(index - 1) ?? to
        const isCrossed = to.y > y !== from.y > y && x < ((from.x - to.x) * (y - to.y)) / (from.y - to.y) + to.x
        return isCrossed ? !isIn : isIn
    }, false)

/** What a line drawn around things has caught: those with their middle in it. */
export const findInside = (items: readonly DrawingItem[], outline: readonly Place[]) => {
    const found = items.flatMap((item, index) => {
        const { left, top, right, bottom } = getItemBox(item)
        return isInside(outline, { x: (left + right) / 2, y: (top + bottom) / 2 }) ? [index] : []
    })
    return listWithGroup(items, found)
}

const mapPlaces = <T extends DrawingItem>(item: T, map: (place: Place) => Place): T =>
    item.type === 'stroke'
        ? { ...item, points: writePoints(listPoints(item).map((point) => ({ ...point, ...map(point) }))) }
        : { ...item, ...map({ x: item.x, y: item.y }) }

export const moveItem = <T extends DrawingItem>(item: T, x: number, y: number) => mapPlaces(item, (place) => ({ x: place.x + x, y: place.y + y }))

/** Makes a thing larger or smaller. `origin` is the place that stays. */
export const scaleItem = <T extends DrawingItem>(item: T, origin: Place, scale: number): T => {
    const moved = mapPlaces(item, ({ x, y }) => ({ x: origin.x + (x - origin.x) * scale, y: origin.y + (y - origin.y) * scale }))
    if (moved.type === 'shape' || moved.type === 'picture') return { ...moved, width: moved.width * scale, height: moved.height * scale }
    return { ...moved, size: moved.size * scale }
}

/** Moves what lies below a line further down, or up again. */
export const makeSpace = (items: readonly DrawingItem[], from: number, by: number) =>
    items.map((item) => {
        const { top, bottom } = getItemBox(item)
        return (top + bottom) / 2 >= from ? moveItem(item, 0, by) : item
    })

/** Turns a stroke that looks like a line, a rectangle or an ellipse into one, or returns `null`. */
export const toShape = (stroke: DrawingStroke): DrawingShapeItem | null => {
    const points = listPoints(stroke)
    const [first] = points
    const last = points.at(-1)
    if (first === undefined || last === undefined || points.length < POINT_LENGTH) return null
    const box = toBox(points)
    const width = box.right - box.left
    const height = box.bottom - box.top
    const base = { type: 'shape', color: stroke.color, size: stroke.size } as const
    const length = Math.hypot(last.x - first.x, last.y - first.y)

    if (length > Math.max(width, height) * (1 - CLOSED_SHARE)) {
        const farthest = Math.max(...points.map((point) => getDistance(first, last, point)))
        if (farthest > length * STRAIGHT_SHARE) return null
        return { ...base, shape: 'line', x: first.x, y: first.y, width: last.x - first.x, height: last.y - first.y }
    }
    if (length > (width + height) * CLOSED_SHARE || Math.min(width, height) < MIN_CLOSED_LENGTH) return null
    const area = Math.abs(
        points.reduce((sum, to, index) => {
            const from = points.at(index - 1) ?? to
            return sum + (from.x * to.y - to.x * from.y) / 2
        }, 0),
    )
    const share = area / (width * height)
    if (share < MIN_FILLED_SHARE) return null
    return { ...base, shape: share > RECTANGLE_SHARE ? 'rectangle' : 'ellipse', x: box.left, y: box.top, width, height }
}
