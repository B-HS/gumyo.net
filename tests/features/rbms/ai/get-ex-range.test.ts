import { expect, test } from 'bun:test'
import { getExRange } from '@features/rbms/ai/get-ex-range'

test('값의 둘레를 조금 남기고, 좁으면 넓히고, 0과 1을 넘지 않는다', () => {
    const wide = getExRange([0.5, 0.8])
    expect(wide.min).toBeCloseTo(0.48)
    expect(wide.max).toBeCloseTo(0.82)

    const narrow = getExRange([0.6])
    expect(narrow.max - narrow.min).toBeCloseTo(0.1)
    expect(getExRange([0, 1])).toEqual({ min: 0, max: 1 })
})
