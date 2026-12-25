import { describe, expect, test } from 'bun:test'
import { getPictureSize, getTextSize, isDrawable } from '@shared/badge/constants/image-rule'

const BADGE = { width: 250, height: 50, fontSize: null, iconSize: null, hasIcon: true }

describe('자동 크기', () => {
    test('글자는 높이의 절반을 올리고 아이콘은 글자의 1.2배다', () => {
        expect(getTextSize({ height: 51, fontSize: null })).toBe(26)
        expect(getPictureSize({ height: 51, fontSize: null, iconSize: null })).toBe(31)
        expect(getPictureSize({ height: 50, fontSize: 32, iconSize: null })).toBe(38)
    })

    test('정한 크기가 있으면 그대로 쓴다', () => {
        expect(getTextSize({ height: 50, fontSize: 32 })).toBe(32)
        expect(getPictureSize({ height: 50, fontSize: 32, iconSize: 28 })).toBe(28)
    })
})

describe('isDrawable', () => {
    test('배지의 넓이에 배율의 제곱을 곱해 센다', () => {
        const badge = { ...BADGE, width: 1000, height: 500, hasIcon: false }

        expect(isDrawable(badge, 2)).toBe(true)
        expect(isDrawable(badge, 3)).toBe(false)
    })

    test('작은 배지도 아이콘이 크면 그리지 못한다', () => {
        expect(isDrawable({ ...BADGE, iconSize: 471 }, 3)).toBe(true)
        expect(isDrawable({ ...BADGE, iconSize: 472 }, 3)).toBe(false)
        expect(isDrawable({ ...BADGE, iconSize: 1414 }, 1)).toBe(true)
        expect(isDrawable({ ...BADGE, iconSize: 1415 }, 1)).toBe(false)
    })

    test('자동 아이콘은 아이콘이 있을 때만 센다', () => {
        expect(isDrawable({ ...BADGE, fontSize: 500 }, 3)).toBe(false)
        expect(isDrawable({ ...BADGE, fontSize: 500, hasIcon: false }, 3)).toBe(true)
        expect(isDrawable({ ...BADGE, width: 400, height: 2356 }, 1)).toBe(true)
        expect(isDrawable({ ...BADGE, width: 400, height: 2357 }, 1)).toBe(false)
    })
})
