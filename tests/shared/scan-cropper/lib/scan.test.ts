import { describe, expect, test } from 'bun:test'
import type { Point, Quad } from '@shared/lib/document-scan/geometry'
import { ScanError, type ScanErrorCode } from '@shared/scan-cropper/lib/errors'
import { scanImage } from '@shared/scan-cropper/lib/scan'
import type { RgbaImage } from '@shared/lib/document-scan/rgba-image.type'

const createImage = (width: number, height: number, colorAt: (x: number, y: number) => [number, number, number, number]): RgbaImage => {
    const data = new Uint8ClampedArray(width * height * 4)

    for (let y = 0; y < height; y += 1) {
        for (let x = 0; x < width; x += 1) {
            const [red, green, blue, alpha] = colorAt(x, y)
            const offset = (y * width + x) * 4
            data[offset] = red
            data[offset + 1] = green
            data[offset + 2] = blue
            data[offset + 3] = alpha
        }
    }

    return { width, height, data }
}

const readPixel = (image: RgbaImage, x: number, y: number) => {
    const offset = (y * image.width + x) * 4
    return Array.from(image.data.slice(offset, offset + 4))
}

const expectScanError = (run: () => unknown, code: ScanErrorCode) => {
    try {
        run()
    } catch (error) {
        expect(error).toBeInstanceOf(ScanError)
        expect(error).toHaveProperty('code', code)
        return
    }

    throw new Error('expected a ScanError')
}

const midpoint = (a: Point, b: Point): Point => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })

const createPaper = ([topLeft, topRight, bottomRight, bottomLeft]: Quad) => {
    const top = midpoint(topLeft, topRight)
    const bottom = midpoint(bottomRight, bottomLeft)
    const sideOf = (point: Point) => Math.sign((bottom.x - top.x) * (point.y - top.y) - (bottom.y - top.y) * (point.x - top.x))
    const leftSide = sideOf(midpoint(topLeft, bottomLeft))

    return createImage(300, 200, (x, y) => (sideOf({ x, y }) === leftSide ? [255, 0, 0, 255] : [0, 0, 255, 255]))
}

const TILTED_QUAD: Quad = [
    { x: 10, y: 10 },
    { x: 250, y: 10 },
    { x: 120, y: 70 },
    { x: 10, y: 70 },
]

const POINTED_QUAD: Quad = [
    { x: 133, y: 53 },
    { x: 94, y: 123 },
    { x: 18, y: 130 },
    { x: 126, y: 11 },
]

describe('scanImage', () => {
    test('이미지 안쪽 사각형을 원본 픽셀 그대로 잘라낸다', () => {
        const image = createImage(5, 5, (x, y) => [x * 10, y * 10, 7, 255])
        const points: Point[] = [
            { x: 1, y: 1 },
            { x: 3, y: 1 },
            { x: 3, y: 3 },
            { x: 1, y: 3 },
        ]
        const result = scanImage(image, points, 'color')

        expect(result.width).toBe(2)
        expect(result.height).toBe(2)
        expect(readPixel(result, 0, 0)).toEqual([10, 10, 7, 255])
        expect(readPixel(result, 1, 0)).toEqual([30, 10, 7, 255])
        expect(readPixel(result, 0, 1)).toEqual([10, 30, 7, 255])
        expect(readPixel(result, 1, 1)).toEqual([30, 30, 7, 255])
    })

    test('그레이스케일 모드는 휘도를 사용한다', () => {
        const image = createImage(4, 4, () => [255, 0, 0, 255])
        const points: Point[] = [
            { x: 0, y: 0 },
            { x: 3, y: 0 },
            { x: 3, y: 3 },
            { x: 0, y: 3 },
        ]
        const result = scanImage(image, points, 'grayscale')

        expect(result.width).toBe(3)
        expect(result.height).toBe(3)
        expect(readPixel(result, 1, 1)).toEqual([76, 76, 76, 255])
    })

    test('흑백 모드는 균일한 회색을 흰색으로 만든다', () => {
        const image = createImage(20, 20, () => [120, 120, 120, 255])
        const points: Point[] = [
            { x: 0, y: 0 },
            { x: 19, y: 0 },
            { x: 19, y: 19 },
            { x: 0, y: 19 },
        ]
        const result = scanImage(image, points, 'bw')

        expect(readPixel(result, 1, 1)).toEqual([255, 255, 255, 255])
        expect(readPixel(result, result.width - 2, result.height - 2)).toEqual([255, 255, 255, 255])
    })

    test('너무 작은 영역은 거부한다', () => {
        const image = createImage(20, 20, () => [0, 0, 0, 255])
        const points: Point[] = [
            { x: 0, y: 0 },
            { x: 1, y: 0 },
            { x: 1, y: 1 },
            { x: 0, y: 1 },
        ]

        expectScanError(() => scanImage(image, points, 'color'), 'too-small')
    })

    test('일직선으로 뭉개진 점들은 거부한다', () => {
        const image = createImage(20, 20, () => [0, 0, 0, 255])
        const points: Point[] = [
            { x: 0, y: 10 },
            { x: 10, y: 10 },
            { x: 19, y: 10 },
            { x: 5, y: 10 },
        ]

        expect(() => scanImage(image, points, 'color')).toThrow()
    })

    test.each([
        ['심하게 기운', TILTED_QUAD],
        ['뾰족한', POINTED_QUAD],
    ])('%s 종이도 왼쪽과 오른쪽이 바뀌지 않는다', (_name, quad) => {
        const result = scanImage(createPaper(quad), quad, 'color')
        const middle = Math.floor(result.height / 2)

        expect(readPixel(result, 2, middle)).toEqual([255, 0, 0, 255])
        expect(readPixel(result, result.width - 3, middle)).toEqual([0, 0, 255, 255])
    })

    test('정렬로 풀리지 않는 사각형에서 좌우 손잡이를 바꾸면 거부한다', () => {
        const [topLeft, topRight, bottomRight, bottomLeft] = TILTED_QUAD

        expectScanError(() => scanImage(createPaper(TILTED_QUAD), [topRight, topLeft, bottomLeft, bottomRight], 'color'), 'not-convex')
    })

    test('한 점이 안으로 들어가 볼록하지 않으면 거부한다', () => {
        const points: Point[] = [
            { x: 10, y: 10 },
            { x: 190, y: 10 },
            { x: 60, y: 60 },
            { x: 10, y: 190 },
        ]

        expectScanError(() => scanImage(createPaper(TILTED_QUAD), points, 'color'), 'not-convex')
    })

    test('숫자가 아닌 좌표는 거부한다', () => {
        const [topLeft, topRight, bottomRight] = TILTED_QUAD

        expectScanError(() => scanImage(createPaper(TILTED_QUAD), [topLeft, topRight, bottomRight, { x: Number.NaN, y: 70 }], 'color'), 'invalid')
    })

    test.each(['grayscale', 'bw'] as const)('%s 모드는 투명한 곳을 흰 종이로 본다', (mode) => {
        const isInk = (x: number, y: number) => x >= 18 && x <= 22 && y >= 18 && y <= 22
        const image = createImage(41, 41, (x, y) => [0, 0, 0, isInk(x, y) ? 255 : 0])
        const points: Point[] = [
            { x: 0, y: 0 },
            { x: 40, y: 0 },
            { x: 40, y: 40 },
            { x: 0, y: 40 },
        ]
        const result = scanImage(image, points, mode)

        expect(readPixel(result, 2, 2)).toEqual([255, 255, 255, 255])
        expect(readPixel(result, 20, 20)).toEqual([0, 0, 0, 255])
    })
})
