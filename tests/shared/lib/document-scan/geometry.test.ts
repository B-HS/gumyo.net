import { describe, expect, test } from 'bun:test'
import { measureQuad, orderPoints, solveHomography, type Point, type Quad } from '@shared/lib/document-scan/geometry'

const project = (matrix: readonly number[], point: Point) => {
    const denominator = (matrix[6] ?? 1) * point.x + (matrix[7] ?? 0) * point.y + (matrix[8] ?? 1)
    return {
        x: ((matrix[0] ?? 0) * point.x + (matrix[1] ?? 0) * point.y + (matrix[2] ?? 0)) / denominator,
        y: ((matrix[3] ?? 0) * point.x + (matrix[4] ?? 0) * point.y + (matrix[5] ?? 0)) / denominator,
    }
}

describe('orderPoints', () => {
    test('뒤섞인 네 점을 좌상단, 우상단, 우하단, 좌하단 순서로 정렬한다', () => {
        const points = [
            { x: 220, y: 200 },
            { x: 100, y: 100 },
            { x: 60, y: 220 },
            { x: 200, y: 80 },
        ]

        expect(orderPoints(points)).toEqual([
            { x: 100, y: 100 },
            { x: 200, y: 80 },
            { x: 220, y: 200 },
            { x: 60, y: 220 },
        ])
    })

    test('축에 나란한 사각형도 올바르게 정렬한다', () => {
        const points = [
            { x: 90, y: 70 },
            { x: 10, y: 10 },
            { x: 10, y: 70 },
            { x: 90, y: 10 },
        ]

        expect(orderPoints(points)).toEqual([
            { x: 10, y: 10 },
            { x: 90, y: 10 },
            { x: 90, y: 70 },
            { x: 10, y: 70 },
        ])
    })

    test('점이 네 개가 아니면 거부한다', () => {
        expect(() =>
            orderPoints([
                { x: 0, y: 0 },
                { x: 1, y: 0 },
                { x: 1, y: 1 },
            ]),
        ).toThrow()
    })
})

describe('measureQuad', () => {
    test('참조 구현과 같은 거리 공식으로 목적지 크기를 계산한다', () => {
        const quad: Quad = [
            { x: 10, y: 10 },
            { x: 100, y: 20 },
            { x: 120, y: 110 },
            { x: 5, y: 90 },
        ]

        expect(measureQuad(quad)).toEqual({ width: 116, height: 92 })
    })
})

describe('solveHomography', () => {
    test('단위 변환은 항등 행렬이 된다', () => {
        const quad: Quad = [
            { x: 0, y: 0 },
            { x: 10, y: 0 },
            { x: 10, y: 10 },
            { x: 0, y: 10 },
        ]

        expect(solveHomography(quad, quad)).toEqual([1, 0, 0, 0, 1, 0, 0, 0, 1])
    })

    test('원근이 있는 네 점을 목적지 사각형으로 정확히 보낸다', () => {
        const source: Quad = [
            { x: 12, y: 18 },
            { x: 210, y: 8 },
            { x: 236, y: 172 },
            { x: 4, y: 190 },
        ]
        const destination: Quad = [
            { x: 0, y: 0 },
            { x: 199, y: 0 },
            { x: 199, y: 299 },
            { x: 0, y: 299 },
        ]
        const matrix = solveHomography(source, destination)

        source.forEach((point, index) => {
            const mapped = project(matrix, point)
            const expected = destination[index]

            expect(mapped.x).toBeCloseTo(expected?.x ?? 0, 6)
            expect(mapped.y).toBeCloseTo(expected?.y ?? 0, 6)
        })
    })

    test('일직선 위의 점들은 변환할 수 없다', () => {
        const line: Quad = [
            { x: 0, y: 0 },
            { x: 10, y: 0 },
            { x: 20, y: 0 },
            { x: 30, y: 0 },
        ]
        const destination: Quad = [
            { x: 0, y: 0 },
            { x: 10, y: 0 },
            { x: 10, y: 10 },
            { x: 0, y: 10 },
        ]

        expect(() => solveHomography(line, destination)).toThrow()
    })
})
