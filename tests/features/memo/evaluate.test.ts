import { describe, expect, test } from 'bun:test'
import { evaluate, evaluateEnd, formatResult } from '@features/memo/calculation/evaluate'

const NONE = new Map<string, number>()
const PRICES = new Map([
    ['단가', 1500],
    ['count', 3],
])

const answer = (text: string, variables = NONE) => {
    const calculation = evaluateEnd(text, variables)
    return calculation === null ? null : formatResult(calculation)
}

describe('줄 끝의 계산', () => {
    test.each([
        ['18,000 + 6,400 + 3,100', '27,500'],
        ['2 + 3 * 4', '14'],
        ['(2 + 3) × 4', '20'],
        ['10 ÷ 4', '2.5'],
        ['3 x 4', '12'],
        ['3x4', '12'],
        ['-2^2', '-4'],
        ['2^3^2', '512'],
        ['0.1 + 0.2', '0.3'],
        ['200 + 10%', '220'],
        ['200 - 10%', '180'],
        ['10% + 5%', '0.15'],
        ['200 * 10%', '20'],
        ['sqrt(16) + abs(-3)', '7'],
        ['2 * pi', '6.28318530718'],
        ['1 / 3', '0.333333333333'],
        ['500 * 3', '1,500'],
        ['2026 - 1', '2025'],
    ])('%s 는 %s 다', (text, result) => {
        expect(answer(text)).toBe(result)
    })

    test.each(['합계 18,000 + 6,400', '합계: 18,000 + 6,400', '12월 합계 (18,000 + 6,400)'])('앞의 글은 건너뛴다: %s', (text) => {
        expect(answer(text)).toBe('24,400')
    })

    test.each(['', '5', '합계', 'a - 5', '3 +', '(2 + 3', '1 / 0', '3 4', '이름 a', '2 ** 3', '5 % 3'])('계산이 아니면 답이 없다: %s', (text) => {
        expect(answer(text)).toBeNull()
    })

    test('값을 준 이름을 쓴다', () => {
        expect(answer('단가 * count', PRICES)).toBe('4,500')
        expect(answer('단가', PRICES)).toBe('1,500')
        expect(evaluate('단가 / 2', PRICES)).toBe(750)
    })

    test('괄호를 아무리 겹쳐도 멈춘다', () => {
        expect(answer(`${'('.repeat(5000)}1 + 1${')'.repeat(5000)}`)).toBeNull()
    })
})
