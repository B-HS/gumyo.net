import { describe, expect, test } from 'bun:test'
import { compute, needsRates } from '@features/memo/calculation/compute'
import { moveNumber, readStep } from '@features/memo/calculation/move-number'

const RATES = new Map([
    ['EUR', 1],
    ['USD', 1.25],
    ['KRW', 1750],
    ['JPY', 175],
])
const NOTHING = new Map<string, number>()

describe('단위 바꾸기', () => {
    test.each([
        ['5 km in miles', '3.10686 mi'],
        ['3 + 4 km in m', '7,000 m'],
        ['100 °F to °C', '37.7778 °C'],
        ['10평을 제곱미터로', '33.0579제곱미터'],
        ['1.5 GB to MB', '1,500 MB'],
        ['90 min in h', '1.5 h'],
        ['5kmをマイルに', '3.10686マイル'],
    ])('%s 는 %s 다', (text, answer) => {
        expect(compute(text, NOTHING, null)).toBe(answer)
    })

    test('서로 다른 종류로는 바꾸지 않는다', () => {
        expect(compute('5 km in kg', NOTHING, null)).toBeNull()
    })
})

describe('환율', () => {
    test.each([
        ['20달러를 원으로', '28,000원'],
        ['$20 in krw', '28,000 KRW'],
        ['7,000원을 달러로', '5.00달러'],
        ['100 usd to jpy', '14,000 JPY'],
        ['20ドルを円に', '2,800円'],
    ])('%s 는 %s 다', (text, answer) => {
        expect(compute(text, NOTHING, RATES)).toBe(answer)
        expect(needsRates(text)).toBe(true)
    })

    test('환율을 모르면 답이 없다', () => {
        expect(compute('20달러를 원으로', NOTHING, null)).toBeNull()
        expect(needsRates('5 km in miles')).toBe(false)
    })
})

describe('숫자 밀기', () => {
    test.each([
        ['18,000', 1, '19,000'],
        ['12', -2, '10'],
        ['0.25', 1, '0.26'],
        ['1', -5, '0'],
    ])('%s 를 %d 번 밀면 %s 다', (text, steps, moved) => {
        expect(moveNumber(text, steps, readStep(text))).toBe(moved)
    })
})
