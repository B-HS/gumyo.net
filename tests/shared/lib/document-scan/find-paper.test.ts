import { describe, expect, test } from 'bun:test'
import { findPaper } from '@shared/lib/document-scan/find-paper'
import type { RgbaImage } from '@shared/lib/document-scan/rgba-image.type'

type Color = readonly [number, number, number]

const WIDTH = 120
const HEIGHT = 160
const WOOD: Color = [170, 120, 70]
const PAPER: Color = [235, 232, 225]
const INK: Color = [40, 40, 45]

const paint = (getColor: (x: number, y: number) => Color): RgbaImage => {
    const data = new Uint8ClampedArray(WIDTH * HEIGHT * 4)
    for (let index = 0; index < WIDTH * HEIGHT; index += 1) data.set([...getColor(index % WIDTH, Math.floor(index / WIDTH)), 255], index * 4)
    return { width: WIDTH, height: HEIGHT, data }
}
/** Paper that lies a little askew, with lines of writing on it. */
const isOnPaper = (x: number, y: number) => {
    const [along, across] = [x - 25 - (y - 20) * 0.08, y - 20 + (x - 25) * 0.08]
    return along >= 0 && along <= 70 && across >= 0 && across <= 110
}

describe('종이 찾기', () => {
    test('나무 책상 위에 비스듬히 놓인 종이의 네 모서리를 찾는다', () => {
        const found = findPaper(paint((x, y) => (isOnPaper(x, y) ? (y % 12 === 0 && x > 35 && x < 80 ? INK : PAPER) : WOOD)))
        const [topLeft, topRight, bottomRight, bottomLeft] = found ?? []
        const isNear = (point: { x: number; y: number } | undefined, x: number, y: number) =>
            expect(Math.hypot((point?.x ?? 0) - x, (point?.y ?? 0) - y)).toBeLessThan(5)
        isNear(topLeft, 25, 20)
        isNear(topRight, 95, 15)
        isNear(bottomRight, 103, 124)
        isNear(bottomLeft, 34, 129)
    })

    test('종이가 없거나, 너무 작거나, 네모나지 않으면 찾지 않는다', () => {
        expect(findPaper(paint(() => WOOD))).toBeNull()
        expect(findPaper(paint((x, y) => (x < 15 && y < 15 ? PAPER : WOOD)))).toBeNull()
        expect(findPaper(paint((x, y) => (Math.hypot(x - 60, y - 80) < 50 ? PAPER : WOOD)))).toBeNull()
    })
})
