import { describe, expect, test } from 'bun:test'
import type { Point } from '@shared/lib/geometry'
import { ScanError } from '@shared/lib/errors'
import { scanImage } from '@shared/lib/scan'
import type { RgbaImage } from '@shared/types/image'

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

        try {
            scanImage(image, points, 'color')
            throw new Error('expected scanImage to throw')
        } catch (error) {
            expect(error).toBeInstanceOf(ScanError)
            if (error instanceof ScanError) {
                expect(error.code).toBe('too-small')
            }
        }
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
})
