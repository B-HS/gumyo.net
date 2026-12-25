import { describe, expect, test } from 'bun:test'
import { clamp, toPercent } from '@shared/lib/math'

describe('clamp', () => {
    test('범위 안으로 줄인다', () => {
        expect(clamp(200, -180, 180)).toBe(180)
        expect(clamp(-200, -180, 180)).toBe(-180)
        expect(clamp(5, 0, 10)).toBe(5)
    })

    test('한쪽만 정할 수 있다', () => {
        expect(clamp(0.1, 0.25)).toBe(0.25)
        expect(clamp(5, 0.25)).toBe(5)
        expect(clamp(5, undefined, 3)).toBe(3)
        expect(clamp(-3)).toBe(-3)
    })

    test('최솟값이 최댓값보다 크면 최댓값을 따른다', () => {
        expect(clamp(5, 10, 1)).toBe(1)
    })

    test('숫자가 아닌 값은 거르지 않는다', () => {
        expect(clamp(Number.NaN, 0, 1)).toBeNaN()
    })
})

describe('toPercent', () => {
    test('전체가 0 이면 0 이다', () => {
        expect(toPercent(0, 0)).toBe(0)
        expect(toPercent(5, 0)).toBe(0)
    })

    test('반올림하지 않고 100 을 넘는 값도 그대로 준다', () => {
        expect(toPercent(3, 12)).toBe(25)
        expect(toPercent(1, 3)).toBeCloseTo(33.3333)
        expect(toPercent(3, 2)).toBe(150)
    })
})
