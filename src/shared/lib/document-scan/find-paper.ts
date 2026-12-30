import type { Point, Quad } from '@shared/lib/document-scan/geometry'
import type { RgbaImage } from '@shared/lib/document-scan/rgba-image.type'

const CHANNEL_COUNT = 4
const LEVELS = 256
const MIN_AREA = 0.12
const MAX_AREA = 0.97
/** How much of the four corners the bright part has to fill, and by how much it may reach out of them. */
const MIN_FILL = 0.8
const MAX_FILL = 1.15
const NEIGHBORS = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
] as const

/** Paper is bright in all colors. Wood or cloth lacks at least one of them. */
const readWhiteness = ({ width, height, data }: RgbaImage) =>
    Uint8Array.from({ length: width * height }, (_, index) => {
        const offset = index * CHANNEL_COUNT
        return Math.min(data[offset] ?? 0, data[offset + 1] ?? 0, data[offset + 2] ?? 0)
    })

/** The level that best parts the dark from the bright, after Otsu. */
const findThreshold = (values: Uint8Array) => {
    const counts = new Uint32Array(LEVELS)
    values.forEach((value) => {
        counts[value] = (counts[value] ?? 0) + 1
    })
    const total = counts.reduce((sum, count, level) => sum + count * level, 0)
    const best = { level: 0, spread: 0 }
    const dark = { count: 0, sum: 0 }
    counts.forEach((count, level) => {
        dark.count += count
        dark.sum += count * level
        const brightCount = values.length - dark.count
        if (dark.count === 0 || brightCount === 0) return
        const spread = dark.count * brightCount * (dark.sum / dark.count - (total - dark.sum) / brightCount) ** 2
        if (spread > best.spread) Object.assign(best, { level, spread })
    })
    return best.level
}

type Part = { size: number; corners: Quad }

/** Follows a bright part from one of its places, and keeps the places farthest toward each corner. */
const followPart = (isBright: Uint8Array, width: number, height: number, start: number): Part => {
    const first = { x: start % width, y: Math.floor(start / width) }
    const corners: [Point, Point, Point, Point] = [first, first, first, first]
    const waiting = [start]
    const found = { size: 0 }
    isBright[start] = 0
    while (waiting.length > 0) {
        const index = waiting.pop() ?? 0
        const x = index % width
        const y = Math.floor(index / width)
        found.size += 1
        if (x + y < corners[0].x + corners[0].y) corners[0] = { x, y }
        if (x - y > corners[1].x - corners[1].y) corners[1] = { x, y }
        if (x + y > corners[2].x + corners[2].y) corners[2] = { x, y }
        if (x - y < corners[3].x - corners[3].y) corners[3] = { x, y }
        NEIGHBORS.forEach(([byX, byY]) => {
            const next = index + byX + byY * width
            if (x + byX < 0 || x + byX >= width || y + byY < 0 || y + byY >= height || isBright[next] !== 1) return
            isBright[next] = 0
            waiting.push(next)
        })
    }
    return { size: found.size, corners }
}

const getArea = (corners: Quad) =>
    Math.abs(
        corners.reduce((sum, to, index) => {
            const from = corners.at(index - 1) ?? to
            return sum + (from.x * to.y - to.x * from.y) / 2
        }, 0),
    )

/**
 * Finds a sheet of paper that lies on something darker, or returns `null`. The corners are places in the picture, from the top left one on.
 * Give it a small picture: a few hundred pixels are enough, and it runs while a camera shows its view.
 */
export const findPaper = (image: RgbaImage): Quad | null => {
    const { width, height } = image
    const whiteness = readWhiteness(image)
    const threshold = findThreshold(whiteness)
    const isBright = whiteness.map((value) => (value > threshold ? 1 : 0))
    const best: { part: Part | null } = { part: null }
    isBright.forEach((_value, index) => {
        if (isBright[index] !== 1) return
        const part = followPart(isBright, width, height, index)
        if (best.part === null || part.size > best.part.size) best.part = part
    })
    const { part } = best
    if (part === null) return null
    const share = part.size / (width * height)
    const fill = part.size / Math.max(1, getArea(part.corners))
    return share < MIN_AREA || share > MAX_AREA || fill < MIN_FILL || fill > MAX_FILL ? null : part.corners
}
