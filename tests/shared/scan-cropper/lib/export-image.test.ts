import { describe, expect, test } from 'bun:test'
import { fitToWidth, getPreviewSize, getRotatedSize } from '@shared/scan-cropper/lib/export-image'

describe('getRotatedSize', () => {
    test.each([
        [0, { width: 300, height: 200 }],
        [90, { width: 200, height: 300 }],
        [180, { width: 300, height: 200 }],
        [270, { width: 200, height: 300 }],
    ] as const)('%d도 돌린 크기를 구한다', (rotation, expected) => {
        expect(getRotatedSize(300, 200, rotation)).toEqual(expected)
    })
})

describe('fitToWidth', () => {
    test('너비에 맞춰 비율대로 줄인다', () => {
        expect(fitToWidth({ width: 300, height: 200 }, 150)).toEqual({ width: 150, height: 100 })
    })

    test('원래 너비보다 키우지 않는다', () => {
        expect(fitToWidth({ width: 300, height: 200 }, 900)).toEqual({ width: 300, height: 200 })
    })

    test('한 변이 1px 보다 작아지지 않는다', () => {
        expect(fitToWidth({ width: 3000, height: 2 }, 0)).toEqual({ width: 1, height: 1 })
    })
})

describe('getPreviewSize', () => {
    test('긴 변을 상한에 맞춘다', () => {
        expect(getPreviewSize({ width: 1000, height: 2000 }, 500)).toEqual({ width: 250, height: 500 })
    })

    test('상한보다 작은 그림은 그대로 둔다', () => {
        expect(getPreviewSize({ width: 100, height: 80 }, 500)).toEqual({ width: 100, height: 80 })
    })
})
