import { describe, expect, test } from 'bun:test'
import { measureOgTextEm } from '@features/og/measure-og-text'

describe('measureOgTextEm', () => {
    test.each(['京', 'の', 'ン', 'ー', '、', '「', '（', '々'])('%s 는 1em 이다', (character) => {
        expect(measureOgTextEm(character, 'sans')).toBe(1)
        expect(measureOgTextEm(character, 'mono')).toBe(1)
    })

    test('한글과 영문의 폭은 원본과 같다', () => {
        expect(measureOgTextEm('가', 'sans')).toBe(0.87)
        expect(measureOgTextEm('·', 'sans')).toBe(0.62)
        expect(measureOgTextEm('w', 'sans')).toBe(0.87)
        expect(measureOgTextEm('w', 'mono')).toBe(0.6)
    })

    test('자간은 글자마다 더한다', () => {
        expect(measureOgTextEm('京都', 'sans', -0.02)).toBeCloseTo(1.96)
    })
})
