import { describe, expect, test } from 'bun:test'
import { getDraggedWidth, getFrameStyle, readAlign, readWidth } from '@features/memo/attachment/picture-size'

const AREA = { left: 100, width: 400 }

describe('그림의 틀', () => {
    test('너비를 고르지 않으면 제 크기보다 커지지 않는다', () => {
        expect(getFrameStyle(null, { width: 320, height: 200 })).toEqual({ aspectRatio: '320 / 200', width: '320px' })
    })

    test('세로로 긴 그림은 높이를 넘지 않게 줄인다', () => {
        expect(getFrameStyle(null, { width: 1000, height: 2000 }).width).toBe('280px')
    })

    test('고른 너비를 따르고, 크기를 몰라도 자리를 잡는다', () => {
        expect(getFrameStyle(0.5, { width: 320, height: 200 }).width).toBe('50%')
        expect(getFrameStyle(0.5, null)).toEqual({ aspectRatio: '4 / 3', width: '50%' })
    })
})

test.each([
    ['left', 300, 0.5],
    ['right', 300, 0.5],
    ['center', 400, 0.5],
    ['left', 499, 1],
    ['left', 90, 0.1],
] as const)('%s 에 놓인 그림의 끝을 %d 까지 끌면 너비가 %d 이다', (align, x, share) => {
    expect(getDraggedWidth(x, AREA, align)).toBe(share)
})

test('본문에 적힌 이상한 값은 버린다', () => {
    expect([readWidth(0.4), readWidth(3), readWidth(-1), readWidth('0.4')]).toEqual([0.4, 1, null, null])
    expect([readAlign('center'), readAlign('top')]).toEqual(['center', 'left'])
})
