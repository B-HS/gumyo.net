import { describe, expect, test } from 'bun:test'
import { normalizeHexColor } from '@shared/lib/hex-color'

describe('normalizeHexColor', () => {
    test('세 자리는 늘리고 소문자로 바꾸고 공백을 뗀다', () => {
        expect(normalizeHexColor('#ABC')).toBe('#aabbcc')
        expect(normalizeHexColor('#FF0088')).toBe('#ff0088')
        expect(normalizeHexColor('  #123456 ')).toBe('#123456')
    })

    test.each(['red', '#12', '#1234', '#12345678', '#ggg', 'abc', '', 'oklch(1 0 0)'])('%p 는 hex 색이 아니다', (value) => {
        expect(normalizeHexColor(value)).toBeNull()
    })
})
